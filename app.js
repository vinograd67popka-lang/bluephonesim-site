(async()=>{
const {getApps,getUpdates,upd,card,reveal,url,date}=BPS,$=id=>document.getElementById(id);
const apps=await getApps(),g=apps.find(a=>a.slug==="bluephonesim")||apps[0],rest=apps.filter(a=>a!==g);
if(g){$("f-icon").src=g.icon;$("f-type").textContent=g.type;$("f-name").textContent=g.name;$("f-desc").textContent=g.description;
 $("f-meta").textContent=g.version?`Версия ${g.version} · ${date(g.date)}`:"Версия не опубликована";$("f-more").href="app.html?id="+encodeURIComponent(g.slug);
 if(url(g.dl)){const l=$("f-dl");l.href=g.dl;l.textContent="Скачать ↓";l.classList.remove("disabled");l.removeAttribute("aria-disabled")}}
else $("game").classList.add("hidden");
const names=Object.fromEntries(apps.map(a=>[a.slug,a.name])),ups=await getUpdates(null,6);
$("updates-list").innerHTML=ups.map(u=>upd(u,names)).join("")||'<div class="empty-state">Обновлений пока нет.</div>';
$("apps-preview").innerHTML=rest.slice(0,6).map(card).join("")||'<div class="empty-state">Новые приложения скоро появятся.</div>';reveal();
})();
