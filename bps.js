(()=>{
const cfg=window.BPS_CONFIG||{};
const ok=cfg.SUPABASE_URL?.startsWith("https://")&&!cfg.SUPABASE_URL.includes("YOUR-PROJECT")&&cfg.SUPABASE_ANON_KEY&&!cfg.SUPABASE_ANON_KEY.includes("YOUR_");
const db=ok&&window.supabase?window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY):null;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const url=u=>/^https?:\/\//i.test(u||"")?esc(u):"";
const pub=p=>p&&db?db.storage.from("releases").getPublicUrl(p).data.publicUrl:"";
const date=d=>new Date(d).toLocaleDateString("ru-RU");
function reveal(){const it=document.querySelectorAll(".reveal:not(.is-visible)");
 if(!("IntersectionObserver"in window))return it.forEach(i=>i.classList.add("is-visible"));
 const o=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("is-visible");o.unobserve(e.target)}}),{threshold:.1});it.forEach(i=>o.observe(i));}
const mapApp=x=>({slug:x.slug,name:x.name,type:x.type,version:x.version,description:x.description,notes:x.release_notes,icon:pub(x.icon_path)||"assets/avatar-placeholder.svg",dl:x.apk_path?pub(x.apk_path):x.download_url,date:x.updated_at});
async function getApps(){
 if(!db)return[];
 const a=await db.from("apps").select("*").eq("published",true).order("sort_order").order("created_at",{ascending:false});
 return(a.data||[]).map(mapApp);}
async function getUpdates(slug,limit=20){
 if(!db)return[];
 let q=db.from("app_versions").select("*").eq("published",true).order("published_at",{ascending:false}).limit(limit);if(slug)q=q.eq("app_id",slug);
 let list=((await q).data||[]).map(v=>({app:v.app_id,version:v.version,date:v.published_at,items:v.changelog||[]}));
 if(!slug||slug==="bluephonesim"){ // старая история релизов BluePhoneSIM сохраняется
  const r=await db.from("releases").select("*").eq("published",true).order("created_at",{ascending:false}).limit(limit);
  (r.data||[]).forEach(x=>{if(!list.some(u=>u.app==="bluephonesim"&&u.version===x.version))list.push({app:"bluephonesim",version:x.version,date:x.created_at,items:[x.description,...(x.changes||[])]})});
  list.sort((p,q)=>new Date(q.date)-new Date(p.date));list=list.slice(0,limit)}
 return list;}
const upd=(u,names)=>`<article class="update-item"><div class="update-meta"><b>${names?esc(names[u.app]||u.app)+" ":""}${esc(u.version)}</b><span>${date(u.date)}</span></div>${u.items.length?`<ul>${u.items.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}</article>`;
const card=a=>`<article class="app-card reveal"><div class="app-top"><img class="app-icon" src="${esc(a.icon)}" alt="" loading="lazy"><div><span class="chip">${esc(a.type)}</span><h3>${esc(a.name)}</h3>${a.version?`<small>Версия ${esc(a.version)}</small>`:""}</div></div><p>${esc(a.description)}</p><div class="app-actions"><a class="button button-dark button-small" href="app.html?id=${encodeURIComponent(a.slug)}">Подробнее</a>${url(a.dl)?`<a class="button button-outline button-small" href="${url(a.dl)}" rel="noopener">Скачать ↓</a>`:""}</div></article>`;
const path=location.pathname,nav=[["index.html","Главная"],["apps.html","Приложения"]];
if(!document.body.classList.contains("admin-body")){
document.body.insertAdjacentHTML("afterbegin",`<header class="topbar wrap"><a class="brand" href="index.html"><span class="brand-mark">B</span><span>BPS dw</span></a><nav>${nav.map(([h,t])=>`<a href="${h}"${path.endsWith(h)||(h=="index.html"&&path.endsWith("/"))?' class="on"':""}>${t}</a>`).join("")}</nav><a class="button button-dark button-small" href="apps.html">Приложения <span>↗</span></a></header>`);
document.body.insertAdjacentHTML("beforeend",`<footer class="footer wrap"><a class="footer-brand" href="index.html"><span class="brand-mark">B</span><span>BPS dw</span></a><div class="footer-links"><a href="https://t.me/BPhoneSIM" target="_blank" rel="noreferrer">Telegram ↗</a><a href="https://youtube.com/@bluephonesimulator" target="_blank" rel="noreferrer">YouTube ↗</a><a href="https://www.tiktok.com/@bluephonesim" target="_blank" rel="noreferrer">TikTok ↗</a><a href="mailto:bluephonesimulator@gmail.com">Почта ↗</a></div><span class="copyright">© ${new Date().getFullYear()}</span></footer>`);}
window.BPS={db,ok,esc,url,pub,date,reveal,getApps,getUpdates,upd,card};
reveal();
})();
