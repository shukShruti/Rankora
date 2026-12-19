
const $=i=>document.getElementById(i);
const W={"On-page":25,"Technical":20,"GEO":20,"Content":15,"Performance":12,"Mobile":8};
let rows=[],meta={};
const C=(cat,name,st,w,d,why,fix)=>rows.push({cat,name,st,w,d,why,fix});
const NT=(cat,name,why)=>C(cat,name,"nt",0,"Needs a live request, so it was not tested here.",why,"Test with a crawler, Search Console or PageSpeed Insights.");
function audit(html,url,S){
 rows=[];const doc=new DOMParser().parseFromString(html,"text/html"),q=s=>[...doc.querySelectorAll(s)];
 let U=null;try{U=url?new URL(url):null}catch(e){}
 const title=(doc.title||"").trim(),md=(doc.querySelector('meta[name="description" i]')||{}).content?.trim()||"";
 const robots=((doc.querySelector('meta[name="robots" i]')||{}).content||"").toLowerCase();
 // On-page
 C("On-page","Page title",!title?"failed":(title.length<30||title.length>60?"warning":"passed"),title?6:12,!title?"No <title> found.":`Title is ${title.length} characters: ${title}`,"Titles are a primary signal for relevance and the clickable headline in results.","Write a unique title of 30–60 characters with your main topic first.");
 C("On-page","Meta description",!md?"failed":(md.length<70||md.length>160?"warning":"passed"),!md?6:4,!md?"No meta description.":`Description is ${md.length} characters.`,"Not a ranking factor, but it shapes the snippet and click-through.","Write a unique summary of 70–160 characters.");
 const h1=q("h1");C("On-page","H1 heading",h1.length===1?"passed":h1.length?"warning":"failed",8,`${h1.length} H1 element(s) found.`,"A clear H1 tells users and crawlers the page topic.","Use exactly one descriptive H1.");
 const hs=q("h1,h2,h3,h4,h5,h6").map(h=>+h.tagName[1]);let skip=0;hs.forEach((l,i)=>{if(i&&l>hs[i-1]+1)skip++});
 C("On-page","H2/H3 structure",q("h2").length?(skip?"warning":"passed"):"warning",4,`${q("h2").length} H2, ${q("h3").length} H3, ${skip} skipped level(s).`,"Headings outline the page for readers and assistive tech.","Use H2 for sections and H3 for subsections without skipping levels.");
 const kw=(title.toLowerCase().match(/[a-z]{4,}/g)||[]).filter(w=>!"with your that this from have home page".includes(w));const hh=q("h1,h2").map(x=>x.textContent.toLowerCase()).join(" ");
 const hit=kw.filter(w=>hh.includes(w));C("On-page","Title keywords in headings",!kw.length?"nt":hit.length?"passed":"warning",3,!kw.length?"No title words to compare.":`${hit.length} of ${kw.length} title words appear in H1/H2.`,"Consistent wording reinforces topic.","Echo the main topic naturally in your H1.");
 const im=q("img"),noalt=im.filter(i=>!i.hasAttribute("alt")),emptyalt=im.filter(i=>i.getAttribute("alt")==="");
 C("On-page","Image alt text",!im.length?"nt":noalt.length?(noalt.length/im.length>.3?"failed":"warning"):"passed",5,`${im.length} images, ${noalt.length} missing alt, ${emptyalt.length} decorative (empty alt).`,"Alt text supports image search and accessibility.","Add short descriptive alt text; use alt=\"\" for decorative images.");
 const canon=(doc.querySelector('link[rel="canonical" i]')||{}).href;C("On-page","Canonical URL",canon?"passed":"warning",5,canon?"Canonical: "+canon:"No canonical link.","Helps consolidate duplicate URLs.","Add <link rel=\"canonical\"> pointing to the preferred URL.");
 const og=q('meta[property^="og:"]').map(m=>m.getAttribute("property"));const ogm=["og:title","og:description","og:image"].filter(p=>!og.includes(p));
 C("On-page","Open Graph tags",!og.length?"warning":ogm.length?"warning":"passed",3,og.length?(ogm.length?"Missing: "+ogm.join(", "):"Core Open Graph tags present."):"No Open Graph tags.","Controls how links look when shared.","Add og:title, og:description and og:image.");
 const bad=/noindex|none/.test(robots);C("On-page","Robots meta tag",bad?"failed":"passed",bad?14:3,bad?"Page is set to noindex.":robots?"Robots: "+robots:"No blocking robots meta tag.","noindex removes the page from search results.","Remove noindex if the page should rank.");
 const links=q("a[href]"),ext=[],int=[];links.forEach(a=>{try{const x=new URL(a.getAttribute("href"),U||"http://x.invalid/");(U?x.host!==U.host:/^https?:/.test(a.getAttribute("href")))?ext.push(x):int.push(x)}catch(e){}});
 C("On-page","Internal and external links",int.length?"passed":"warning",3,`${links.length} links: ${int.length} internal, ${ext.length} external.${U?"":" Add the URL for an exact split."}`,"Internal links help discovery and distribute authority.","Link to related pages with descriptive anchor text.");
 if(U){const ok=U.pathname.length<80&&!/[A-Z_]/.test(U.pathname)&&U.search.split("&").length<3;C("On-page","URL structure",ok?"passed":"warning",2,"Path: "+U.pathname,"Short, readable URLs are easier to share and understand.","Use lowercase words separated by hyphens.")}else C("On-page","URL structure","nt",0,"Enter the URL to test.","Readable URLs help users.","Add the page URL.");
 // Technical
 C("Technical","HTTPS",!U?"nt":U.protocol==="https:"?"passed":"failed",U?10:0,!U?"Enter the URL to test.":"Protocol: "+U.protocol,"HTTPS protects users and is a light ranking signal.","Serve the site over HTTPS and redirect HTTP.");
 const lang=doc.documentElement.getAttribute("lang");C("Technical","HTML lang attribute",lang?"passed":"warning",3,lang?"lang="+lang:"Missing lang.","Helps browsers, readers and search engines pick language.","Add lang=\"en\" (or your language) to <html>.");
 C("Technical","Character encoding",doc.querySelector("meta[charset],meta[http-equiv='Content-Type' i]")?"passed":"warning",2,"Charset declaration "+(doc.querySelector("meta[charset]")?"found.":"not found."),"Prevents garbled text.","Add <meta charset=\"utf-8\"> early in <head>.");
 const ld=q('script[type="application/ld+json"]');let okld=0,types=[];ld.forEach(s=>{try{const j=JSON.parse(s.textContent);okld++;(j["@graph"]||[j]).forEach(n=>n["@type"]&&types.push(n["@type"]))}catch(e){}});
 C("Technical","Structured data (JSON-LD)",!ld.length?"warning":okld<ld.length?"failed":"passed",4,!ld.length?"No JSON-LD found.":`${okld}/${ld.length} valid block(s). Types: ${types.flat().join(", ")||"none"}`,"Schema can enable rich results. It is not a direct ranking factor.","Add relevant schema.org markup and validate it.");
 const mixed=U&&U.protocol==="https:"?q("[src],link[href]").filter(e=>/^http:\/\//i.test(e.getAttribute("src")||(e.tagName==="LINK"?e.getAttribute("href"):"")||"")).length:null;
 C("Technical","Mixed content",mixed===null?"nt":mixed?"failed":"passed",mixed===null?0:5,mixed===null?"Needs an https:// URL.":`${mixed} http:// resource(s).`,"Browsers block or warn on insecure resources.","Load all resources over HTTPS.");
 serverChecks(S,U);
 // Performance
 const size=new Blob([html]).size,sc=q("script[src]"),css=q('link[rel="stylesheet" i]');
 C("Performance","HTML size",size<100e3?"passed":size<300e3?"warning":"failed",4,(size/1024).toFixed(1)+" KB of HTML.","Large HTML slows parsing and first render.","Trim inline data and unused markup.");
 const blocking=q("head script[src]").filter(s=>!s.async&&!s.defer&&s.type!=="module").length;
 C("Performance","Render-blocking scripts",blocking?"warning":"passed",4,`${blocking} synchronous script(s) in <head>.`,"Blocking scripts delay first paint.","Add defer or async, or move scripts to the end of <body>.");
 C("Performance","Requests (scripts + styles)",sc.length+css.length>25?"warning":"passed",3,`${sc.length} scripts, ${css.length} stylesheets, ${im.length} images.`,"Fewer requests usually load faster.","Bundle and remove unused files.");
 const nd=im.filter(i=>!(i.getAttribute("width")&&i.getAttribute("height")));C("Performance","Image dimensions",!im.length?"nt":nd.length?"warning":"passed",3,`${nd.length} of ${im.length} images lack width/height.`,"Dimensions prevent layout shift (CLS).","Set width and height attributes on images.");
 const lz=im.filter(i=>i.loading==="lazy").length;C("Performance","Lazy loading",!im.length?"nt":im.length<4?"passed":lz?"passed":"warning",2,`${lz} of ${im.length} images use loading="lazy".`,"Defers offscreen images.","Add loading=\"lazy\" to below-the-fold images.");
 perfChecks(S);NT("Performance","Core Web Vitals","Needs a Lighthouse lab run, for example PageSpeed Insights.");
 // Mobile
 const vp=(doc.querySelector('meta[name="viewport" i]')||{}).content||"";C("Mobile","Viewport meta tag",/width\s*=\s*device-width/.test(vp)?"passed":"failed",10,vp?"viewport: "+vp:"Missing viewport tag.","Without it pages render zoomed out on phones. Google uses mobile-first indexing.","Add <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">.");
 C("Mobile","Zoom allowed",/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/.test(vp)?"warning":"passed",2,/user-scalable|maximum-scale/.test(vp)?"Viewport restricts zoom.":"Zoom is not restricted.","Blocking zoom hurts accessibility.","Remove user-scalable=no and maximum-scale=1.");
 const rs=im.filter(i=>i.srcset||i.closest("picture")).length;C("Mobile","Responsive images",!im.length?"nt":rs?"passed":"warning",2,`${rs} of ${im.length} images use srcset or <picture>.`,"Smaller files for small screens.","Use srcset and sizes.");
 const fw=q("[style]").filter(e=>/width\s*:\s*\d{4,}px/.test(e.getAttribute("style"))).length;C("Mobile","Fixed-width layout",fw?"warning":"passed",3,`${fw} element(s) with inline widths of 1000px or more.`,"Fixed wide elements cause sideways scrolling.","Use relative widths and max-width:100%.");
 NT("Mobile","Mobile PageSpeed score","Requires a live Lighthouse run.");
 // Content
 doc.querySelectorAll("script,style,noscript").forEach(e=>e.remove());const text=(doc.body?doc.body.textContent:"").replace(/\s+/g," ").trim(),words=text.match(/[\p{L}\p{N}']+/gu)||[];
 C("Content","Word count",words.length>=300?"passed":words.length>=100?"warning":"failed",6,words.length+" words.","Thin pages rarely satisfy search intent. There is no magic word count.","Cover the topic fully for your reader.");
 const ratio=text.length/Math.max(size,1)*100;C("Content","Text-to-HTML ratio",ratio>=10?"passed":"warning",1,ratio.toFixed(1)+"% (diagnostic only, not a Google factor).","A very low ratio can signal bloated markup.","Remove unnecessary markup if the page is code-heavy.");
 const sen=(text.match(/[.!?]+(\s|$)/g)||[]).length||1,syl=words.reduce((a,w)=>a+Math.max(1,(w.toLowerCase().replace(/e$/,"").match(/[aeiouy]+/g)||[]).length),0);
 const fre=words.length>30?206.835-1.015*words.length/sen-84.6*syl/words.length:null;
 C("Content","Readability (Flesch, English)",fre===null?"nt":fre>=50?"passed":fre>=30?"warning":"failed",3,fre===null?"Too little text.":"Flesch score "+fre.toFixed(0)+" (higher is easier).","Clear writing keeps readers engaged. Valid for English only.","Shorter sentences and simpler words.");
 const empty=im.length-q("img[alt]:not([alt=''])").length-emptyalt.length;C("Content","Duplicate title and description",undefined,0);rows.pop();NT("Content","Duplicate titles/descriptions","Needs multiple pages crawled.");
 geoChecks(doc,text,words,S,types.flat(),html,ext,int);
 // keywords
 const stop=new Set("the and for are but not you all can had her was one our out has have this that with from they will your what when who how why which their there been more than also into only about other would these some them then just like over such here each very".split(" "));
 const f={};words.map(w=>w.toLowerCase()).filter(w=>w.length>3&&!stop.has(w)).forEach(w=>f[w]=(f[w]||0)+1);
 meta={title:title,md:md,kw:Object.entries(f).sort((a,b)=>b[1]-a[1]).slice(0,8),words:words.length,url:url};
 return rows;
}

function parseRobots(t){const g=[];let cur=null,last=0;(t||"").split(/\r?\n/).forEach(l=>{l=l.split("#")[0].trim();const m=l.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);if(!m)return;const k=m[1].toLowerCase(),v=m[2].trim();if(k==="user-agent"){if(!cur||last!==0){cur={a:[],d:[]};g.push(cur)}cur.a.push(v.toLowerCase());last=0}else if(cur){last=1;if(k==="disallow")cur.d.push(v)}});return g}
function blocked(g,bot){const m=g.filter(x=>x.a.includes(bot.toLowerCase())),r=m.length?m:g.filter(x=>x.a.includes("*"));return r.some(x=>x.d.includes("/"))}
function serverChecks(S,U){
 const st=S.status;C("Technical","HTTP status code",st===200?"passed":st<400?"warning":"failed",st===200?6:12,"Final status: "+st+".","Search engines only index pages that return 200.","Make the page return 200 OK.");
 const h=S.redirects.length;C("Technical","Redirect handling",h===0?"passed":h<=2?"passed":"warning",3,h?h+" redirect(s): "+S.redirects.map(x=>x.status).join(" → ")+" → "+st:"No redirects.","Long chains waste crawl budget and slow users.","Redirect once, directly to the final URL.");
 const xr=(S.headers["x-robots-tag"]||"").toLowerCase();if(xr)C("Technical","X-Robots-Tag header",/noindex|none/.test(xr)?"failed":"passed",/noindex|none/.test(xr)?14:2,"X-Robots-Tag: "+xr,"A noindex header removes the page from results.","Remove noindex if the page should rank.");
 const rb=S.robots,g=parseRobots(rb.text),all=blocked(g,"*");
 C("Technical","robots.txt",rb.status!==200?"warning":all?"failed":"passed",rb.status===200&&all?14:3,rb.status!==200?"No robots.txt returned (status "+rb.status+").":all?"robots.txt blocks all crawlers (Disallow: /).":"robots.txt found and does not block the whole site.","It tells crawlers what they may fetch.","Add a robots.txt that allows important pages and lists your sitemap.");
 const sm=S.sitemap;C("Technical","XML sitemap",sm.status===200&&sm.url_count>0?"passed":"warning",4,sm.status===200?sm.url_count+" URL(s) listed.":"No sitemap found (status "+sm.status+").","Sitemaps help discovery of new and deep pages.","Publish /sitemap.xml and reference it in robots.txt.");
 const bad=S.links.filter(l=>l.status===null||l.status>=400);C("Technical","Broken internal links",!S.links.length?"nt":bad.length?"failed":"passed",S.links.length?5:0,S.links.length?`${S.links.length} of ${S.links_total} internal links checked, ${bad.length} broken${bad.length?": "+bad.slice(0,3).map(l=>l.url+" ("+(l.status||"no response")+")").join(", "):""}.`:"No internal links to check.","Broken links waste crawl budget and frustrate users.","Fix or remove the broken URLs.");
 const H=S.headers,sh=["strict-transport-security","x-content-type-options","referrer-policy"].filter(k=>H[k]).length+(H["x-frame-options"]||/frame-ancestors/.test(H["content-security-policy"]||"")?1:0);
 C("Technical","Security headers",sh>=3?"passed":sh>=1?"warning":"failed",3,sh+" of 4 key headers present (HSTS, nosniff, referrer policy, frame protection).","Security signals build trust and protect users. They are not a direct ranking factor.","Add the missing headers in your server or CDN config.");
}
function perfChecks(S){
 const t=S.time_ms;C("Performance","Server response time",t<800?"passed":t<2000?"warning":"failed",5,t+" ms to download the HTML (from the audit server).","Slow servers delay everything and hurt Core Web Vitals.","Use caching, a CDN and faster hosting.");
 const ce=(S.headers["content-encoding"]||"").toLowerCase();C("Performance","Text compression",/gzip|br|zstd|deflate/.test(ce)?"passed":"warning",3,ce?"Compression: "+ce:"HTML is not compressed.","Compression cuts transfer size.","Enable gzip or Brotli.");
}
function geoChecks(doc,text,words,S,types,html,ext,int){
 const g=parseRobots(S.robots.text),bots=["GPTBot","ClaudeBot","PerplexityBot","Google-Extended","CCBot"],bl=S.robots.status===200?bots.filter(b=>blocked(g,b)):[];
 C("GEO","AI crawler access",bl.length?"warning":"passed",6,bl.length?"robots.txt blocks: "+bl.join(", ")+".":S.robots.status===200?"No major AI crawler is blocked.":"No robots.txt, so nothing is blocked.","Blocked AI crawlers cannot use your content in AI answers. Blocking can be intentional.","Allow the bots you want to be cited by; keep blocks only on purpose.");
 C("GEO","llms.txt file",S.llms.status===200?"passed":"warning",2,S.llms.status===200?"llms.txt found.":"No llms.txt.","An emerging convention for guiding AI tools. Major engines have not confirmed they use it.","Optional: add /llms.txt summarizing key pages.");
 const ent=["Organization","Person","LocalBusiness","Article","BlogPosting","NewsArticle","Product","FAQPage","HowTo","WebSite","WebPage","Recipe","Event","Service"].filter(t=>types.includes(t));
 C("GEO","Entity structured data",ent.length?"passed":"warning",6,ent.length?"Found: "+ent.join(", "):"No entity schema (Organization, Article, Product, FAQ...).","Schema states clearly who and what the page is about, which helps search and AI systems.","Add Organization plus a page-type schema in JSON-LD.");
 const js=!!doc.querySelector("#root:empty,#app:empty,#__next:empty");
 C("GEO","Content readable without JavaScript",words.length>=100&&!js?"passed":"failed",8,words.length+" words in the raw HTML"+(js?"; an empty app container suggests client-side rendering.":"."),"Many crawlers, including AI ones, do not run JavaScript.","Server-render or pre-render the main content.");
 const hq=[...doc.querySelectorAll("h2,h3")].filter(h=>/\?\s*$|^(how|what|why|when|where|who|which|can|does|is|are)\b/i.test(h.textContent.trim())).length,ls=doc.querySelectorAll("ul,ol,table").length;
 C("GEO","Answer-ready structure",hq||ls>=2?"passed":"warning",5,`${hq} question-style heading(s), ${ls} list/table element(s).`,"Clear questions, lists and tables are easy for AI systems to quote.","Add question headings with short direct answers, plus lists or tables.");
 const au=!!doc.querySelector('meta[name="author" i],[rel="author"],[itemprop="author"]')||/"author"/.test(html),dt=!!doc.querySelector("time[datetime],meta[property='article:modified_time'],meta[property='article:published_time']")||/"date(Published|Modified)"/.test(html);
 C("GEO","Authorship and freshness",au&&dt?"passed":"warning",4,`Author signal: ${au?"yes":"no"}. Date signal: ${dt?"yes":"no"}.`,"Visible authors and dates support trust (E-E-A-T) on informational pages.","Show an author and published/updated date, and mark them up.");
 const nums=(text.match(/\d+(\.\d+)?\s?%|\$\s?\d|\b\d{4}\b/g)||[]).length;
 C("GEO","Sources and facts",ext.length>=2||nums>=3?"passed":"warning",3,`${ext.length} external link(s), ${nums} numeric facts.`,"Cited facts make content more credible and quotable.","Support claims with specific numbers and link to reputable sources.");
 const sem=["main","article","section","nav","header"].filter(t=>doc.querySelector(t)).length;C("GEO","Semantic HTML",sem>=3?"passed":"warning",3,sem+" of 5 landmark elements used.","Semantic markup helps machines understand page structure.","Use main, article, section, nav and header.");
 const hs=[...int,...ext].map(x=>x.pathname.toLowerCase()),tr=["about","contact","privacy"].filter(k=>hs.some(p=>p.includes(k)));C("GEO","Trust pages",tr.length>=2?"passed":"warning",3,"Links found to: "+(tr.join(", ")||"none")+".","About, contact and policy pages signal a real, accountable entity.","Link to About, Contact and Privacy pages.");
}
const F={passed:1,warning:.5,failed:0};
function score(){const cs={};Object.keys(W).forEach(c=>{const r=rows.filter(x=>x.cat===c&&x.st!=="nt"&&x.w>0),t=r.reduce((a,x)=>a+x.w,0);cs[c]=t?Math.round(r.reduce((a,x)=>a+x.w*F[x.st],0)/t*100):null});
 let n=0,d=0;for(const c in cs)if(cs[c]!==null){n+=cs[c]*W[c];d+=W[c]}return{cs,all:d?Math.round(n/d):0}}
const col=s=>s>=80?"var(--ok)":s>=50?"var(--warn)":"var(--bad)";
const lab={passed:"Passed",warning:"Warning",failed:"Failed",nt:"Not tested"};
function toast(m){const e=$('err');e.textContent=m}
function el(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function show(){
 const s=score(),R=$("res");R.textContent="";R.hidden=false;
 const cnt=k=>rows.filter(r=>r.st===k).length,ov=el("div","box ov");
 const r=44,circ=2*Math.PI*r;ov.innerHTML=`<svg class="ring" viewBox="0 0 100 100" role="img" aria-label="Overall SEO score ${s.all} out of 100"><circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--line)" stroke-width="9"/><circle cx="50" cy="50" r="${r}" fill="none" stroke="${col(s.all)}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${circ*s.all/100} ${circ}" transform="rotate(-90 50 50)"/><text x="50" y="55" text-anchor="middle" font-size="26" font-weight="800" fill="currentColor">${s.all}</text></svg>`;
 const side=el("div");const h=el("h2",null,"Audit results");h.style.margin="0 0 4px";
 const u=el("div","note",meta.url+" · "+new Date().toLocaleString());
 const st=el("div","stats");[["Checks run",rows.length-cnt("nt")],["Passed",cnt("passed")],["Warnings",cnt("warning")],["Critical",cnt("failed")],["Not tested",cnt("nt")]].forEach(a=>{const d=el("div","st");d.append(el("b",null,a[1]),el("span","note",a[0]));st.append(d)});
 side.append(h,u,st);ov.append(side);R.append(ov);
 const cats=el("div","cats");for(const c in W){const d=el("div","box cat"),v=s.cs[c];d.append(el("span","note",c+" ("+W[c]+"%)"),el("br"),el("b",null,v===null?"–":v));const b=el("div","bar"),i=el("i");i.style.width=(v||0)+"%";i.style.background=col(v||0);b.append(i);d.append(b);cats.append(d)}R.append(cats);
 // plan
 const box=el("div","box plan"),pl=[["Fix critical issues first","failed"],["Then resolve warnings","warning"]];box.append(el("h3",null,"Action plan"));
 const ol=el("ol");[["failed","Fix critical issues"],["warning","Improve warnings"]].forEach(([k,t])=>{const l=rows.filter(r=>r.st===k).sort((a,b)=>b.w-a.w);if(l.length){const li=el("li",null,t+": "+l.slice(0,6).map(x=>x.name).join(", ")+(l.length>6?" and "+(l.length-6)+" more.":"."));ol.append(li)}});
 if(!ol.children.length)ol.append(el("li",null,"No critical issues or warnings in the tested checks. Run the Not tested items with a live tool."));box.append(ol);
 if(meta.kw.length)box.append(el("p","note","Most-used words on the page: "+meta.kw.map(k=>k[0]+" ("+k[1]+")").join(", ")+". These are counts from your page, not search volume."));R.append(box);
 // filters + table
 const fl=el("div","filters noprint"),sc=document.createElement("select"),ss=document.createElement("select");sc.setAttribute("aria-label","Category");ss.setAttribute("aria-label","Status");
 [["","All categories"],...Object.keys(W).map(c=>[c,c])].forEach(o=>sc.add(new Option(o[1],o[0])));[["","All statuses"],["failed","Critical"],["warning","Warnings"],["passed","Passed"],["nt","Not tested"]].forEach(o=>ss.add(new Option(o[1],o[0])));
 const csv=el("button",null,"Download CSV");const pr=el("button",null,"Print / Save PDF");pr.onclick=()=>print();fl.append(sc,ss,csv,pr);R.append(fl);
 const tw=el("div","tw"),tb=document.createElement("table");tb.innerHTML="<thead><tr><th>SEO check</th><th>Category</th><th>Status</th><th>Description</th><th>Recommended fix</th></tr></thead>";const body=document.createElement("tbody");tb.append(body);tw.append(tb);R.append(tw);
 const note=el("p","note","Use Print / Save PDF to keep a copy. The score reflects SEO health, not a Google ranking factor.");R.append(note);
 function draw(){body.textContent="";const o={failed:0,warning:1,passed:2,nt:3};rows.filter(r=>(!sc.value||r.cat===sc.value)&&(!ss.value||r.st===ss.value)).sort((a,b)=>o[a.st]-o[b.st]||b.w-a.w).forEach(r=>{const tr=document.createElement("tr"),a=el("td"),p=el("td");a.append(el("b",null,r.name));p.append(el("span","pill "+r.st,lab[r.st]));
  const d=el("td",null,r.d);d.append(el("small",null,"Why: "+r.why));tr.append(a,el("td",null,r.cat),p,d,el("td",null,r.st==="passed"?"–":r.fix));body.append(tr)});if(!body.children.length){const tr=document.createElement("tr"),td=el("td",null,"No checks match these filters.");td.colSpan=5;tr.append(td);body.append(tr)}}
 sc.onchange=ss.onchange=draw;draw();
 csv.onclick=()=>{const q=v=>'"'+String(v).replace(/"/g,'""')+'"';const t=["Check,Category,Status,Description,Why it matters,Fix"].concat(rows.map(r=>[r.name,r.cat,lab[r.st],r.d,r.why,r.fix].map(q).join(","))).join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([t],{type:"text/csv"}));a.download="rankora-audit.csv";a.click()};
 R.scrollIntoView({behavior:"smooth"});
}
$("form").onsubmit=async e=>{e.preventDefault();if(location.protocol==="file:"){$("err").textContent="This file was opened directly. It needs the Rankora server: run uvicorn app:app, then open http://localhost:8000.";return}const er=$("err"),b=$("run");er.textContent="";b.disabled=true;$("prog").textContent="Fetching page, robots.txt, sitemap and links. This takes 5–20 seconds...";
 try{const r=await fetch("/api/audit?url="+encodeURIComponent($("u").value.trim()));const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.detail||"The audit failed. Please try again.");audit(j.html,j.final_url,j);show()}
 catch(x){er.textContent=x instanceof TypeError?"Cannot reach the Rankora server. Open the app through the running server (for example http://localhost:8000 or your Render link), not by double-clicking index.html.":(x.message||"Could not analyze this URL.")}finally{b.disabled=false;$("prog").textContent=""}};
