(async()=>{
const {getApps,card,reveal,esc,url,date}=BPS,$=id=>document.getElementById(id);
const apps=await getApps(),g=apps.find(a=>a.builtin),rest=apps.filter(a=>!a.builtin);
if(g){$("f-icon").src=g.icon;$("f-type").textContent=g.type;$("f-name").textContent=g.name;$("f-desc").textContent=g.description;
 $("f-meta").textContent=g.version?`Версия ${g.version} · ${date(g.date)}`:"Версия не опубликована";
 if(url(g.dl)){const l=$("f-dl");l.href=g.dl;l.textContent="Скачать APK ↓";l.classList.remove("disabled");l.removeAttribute("aria-disabled")}
 $("updates-list").innerHTML=(g.releases||[]).slice(0,5).map(r=>`<article class="update-item"><div class="update-meta"><b>${esc(r.version)}</b><span>${date(r.created_at)}</span></div><h3>${esc(r.description)}</h3>${(r.changes||[]).length?`<ul>${r.changes.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}</article>`).join("")||'<div class="empty-state">Обновлений пока нет.</div>'}
$("apps-preview").innerHTML=rest.slice(0,6).map(card).join("")||'<div class="empty-state">Новые приложения скоро появятся.</div>';reveal();
})();
