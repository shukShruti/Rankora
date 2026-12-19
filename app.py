"""Rankora backend: a safe page fetcher. Scoring happens in index.html from this data."""
import asyncio, ipaddress, os, socket, time
from pathlib import Path
from urllib.parse import urljoin, urlparse, urldefrag
import httpx
from bs4 import BeautifulSoup
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles

app = FastAPI(title="Rankora", docs_url=None, redoc_url=None)
UA = "Mozilla/5.0 (compatible; RankoraBot/1.0)"
MAX_BYTES, TIMEOUT, MAX_HOPS, LINK_CHECKS = 2_000_000, 10, 5, 12
TEST_MODE = os.getenv("RANKORA_ALLOW_PRIVATE") == "1"  # tests only, never in production
HITS: dict[str, list[float]] = {}


class Blocked(Exception):
    pass


async def check_url(url: str) -> None:
    p = urlparse(url)
    if p.scheme not in ("http", "https") or not p.hostname or p.username or p.password:
        raise Blocked("Only plain http:// or https:// URLs are allowed.")
    if not TEST_MODE and p.port not in (None, 80, 443):
        raise Blocked("Only ports 80 and 443 are allowed.")
    try:
        infos = await asyncio.get_running_loop().getaddrinfo(
            p.hostname, p.port or (443 if p.scheme == "https" else 80), type=socket.SOCK_STREAM)
    except socket.gaierror:
        raise Blocked("That domain could not be found.")
    for info in infos:
        if not TEST_MODE and not ipaddress.ip_address(info[4][0]).is_global:
            raise Blocked("Private, local and internal addresses are blocked.")


async def fetch(client, url, method="GET"):
    """Fetch with a manual redirect loop so every hop is re-validated (SSRF guard)."""
    hops = []
    for _ in range(MAX_HOPS + 1):
        await check_url(url)
        async with client.stream(method, url, headers={"User-Agent": UA, "Accept": "text/html,*/*;q=0.8"}) as r:
            loc = r.headers.get("location")
            if r.status_code in (301, 302, 303, 307, 308) and loc:
                hops.append({"url": url, "status": r.status_code})
                url = urljoin(url, loc)
                continue
            body = b""
            if method == "GET":
                async for chunk in r.aiter_bytes():
                    body += chunk
                    if len(body) > MAX_BYTES:
                        break
            return r.status_code, dict(r.headers), body[:MAX_BYTES], url, hops, r.encoding
    raise Blocked("Too many redirects.")


async def side(client, url):
    try:
        st, h, body, *_ = await fetch(client, url)
        ok = st == 200 and "html" not in h.get("content-type", "")
        return {"status": st, "text": body.decode("utf-8", "replace")[:60000] if ok else ""}
    except Exception:
        return {"status": None, "text": ""}


async def link_status(client, sem, url):
    async with sem:
        try:
            st, *_ = await fetch(client, url, "HEAD")
            if st in (403, 405, 501):
                st, *_ = await fetch(client, url, "GET")
            return {"url": url, "status": st}
        except Exception:
            return {"url": url, "status": None}


@app.get("/api/audit")
async def audit(request: Request, url: str):
    ip, now = request.client.host if request.client else "x", time.time()
    HITS[ip] = [t for t in HITS.get(ip, []) if now - t < 60]
    if len(HITS[ip]) >= 10:
        raise HTTPException(429, "Too many audits. Please wait a minute.")
    HITS[ip].append(now)

    url = url.strip()
    if "://" not in url:
        url = "https://" + url
    async with httpx.AsyncClient(timeout=TIMEOUT, follow_redirects=False) as c:
        t0 = time.perf_counter()
        try:
            status, headers, body, final, hops, enc = await fetch(c, url)
        except Blocked as e:
            raise HTTPException(400, str(e))
        except httpx.HTTPError as e:
            raise HTTPException(502, f"The website could not be reached ({type(e).__name__}).")
        ms = round((time.perf_counter() - t0) * 1000)
        ctype = headers.get("content-type", "")
        if "html" not in ctype and body[:200].lstrip().lower()[:1] != b"<":
            raise HTTPException(422, "That URL did not return an HTML page.")
        html = body.decode(enc or "utf-8", "replace")
        fp = urlparse(final)
        origin = f"{fp.scheme}://{fp.netloc}"

        robots = await side(c, origin + "/robots.txt")
        sm_url = origin + "/sitemap.xml"
        for line in robots["text"].splitlines():
            if line.lower().startswith("sitemap:"):
                sm_url = line.split(":", 1)[1].strip()
                break
        soup = BeautifulSoup(html, "html.parser")
        seen, targets = set(), []
        for a in soup.find_all("a", href=True):
            u = urldefrag(urljoin(final, a["href"]))[0]
            pu = urlparse(u)
            if pu.scheme in ("http", "https") and pu.netloc == fp.netloc and u not in seen and u != final:
                seen.add(u)
                targets.append(u)
        sem = asyncio.Semaphore(6)
        sitemap, llms, links = await asyncio.gather(
            side(c, sm_url), side(c, origin + "/llms.txt"),
            asyncio.gather(*[link_status(c, sem, u) for u in targets[:LINK_CHECKS]]))
    keep = ["strict-transport-security", "content-security-policy", "x-frame-options", "x-content-type-options",
            "referrer-policy", "permissions-policy", "x-robots-tag", "content-encoding", "cache-control"]
    return {
        "final_url": final, "status": status, "redirects": hops, "time_ms": ms, "bytes": len(body),
        "headers": {k: v[:300] for k, v in headers.items() if k.lower() in keep},
        "html": html, "robots": robots, "llms": {"status": llms["status"]},
        "sitemap": {"status": sitemap["status"], "url_count": sitemap["text"].count("<loc>")},
        "links": list(links), "links_total": len(targets),
    }


BASE = Path(__file__).parent
app.mount("/static", StaticFiles(directory=BASE / "static"), name="static")
PAGES = {"/": "index.html", "/features": "features.html", "/how-it-works": "how-it-works.html", "/about": "about.html"}


def page(name):
    async def handler():
        return FileResponse(BASE / name)
    return handler


for route, name in PAGES.items():
    app.get(route, include_in_schema=False)(page(name))


@app.get("/robots.txt", include_in_schema=False)
async def robots_txt(request: Request):
    return PlainTextResponse(f"User-agent: *\nAllow: /\nSitemap: {request.base_url}sitemap.xml\n")


@app.get("/sitemap.xml", include_in_schema=False)
async def sitemap_xml(request: Request):
    base = str(request.base_url).rstrip("/")
    urls = "".join(f"<url><loc>{base}{r}</loc></url>" for r in PAGES)
    return PlainTextResponse(f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>', media_type="application/xml")
