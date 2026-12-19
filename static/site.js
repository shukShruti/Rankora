(function(){
var rm=matchMedia("(prefers-reduced-motion: reduce)").matches;
function count(el){var n=+el.dataset.n;if(rm){el.textContent=n;return}var t0;(function f(t){t0=t0||t;var p=Math.min((t-t0)/1400,1);el.textContent=Math.round(n*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(f)})(performance.now())}
var io="IntersectionObserver" in window?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");if(e.target.dataset.n)count(e.target);io.unobserve(e.target)}})},{threshold:.2}):null;
document.querySelectorAll(".rv,[data-n]").forEach(function(e){if(io)io.observe(e);else{e.classList.add("in");if(e.dataset.n)e.textContent=e.dataset.n}});
var num=document.getElementById("pvnum");
if(num){if(rm)num.textContent="87";else(function run(){var t0;function f(t){t0=t0||t;var p=Math.min((t-t0)/3600,1);num.textContent=Math.round(87*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(f);else setTimeout(run,2600)}requestAnimationFrame(f)})()}
})();