(async()=>{
const {getApps,card,reveal,esc,url,date}=BPS,$=id=>document.getElementById(id);
const apps=await getApps(),g=apps.find(a=>a.builtin);
if(g){$("download-title").textContent=`BluePhoneSIM ${g.version}`;$("download-description").textContent=g.notes||g.description;$("version-label").textContent=`Версия ${g.version}`;$("release-date").textContent=date(g.date);
 if(url(g.dl)){const l=$("apk-link");l.href=g.dl;l.textContent="Скачать APK ↓";l.classList.remove("disabled");l.removeAttribute("aria-disabled")}
 $("updates-list").innerHTML=g.releases.slice(0,5).map(r=>`<article class="update-item"><div class="update-meta"><b>${esc(r.version)}</b><span>${date(r.created_at)}</span></div><h3>${esc(r.description)}</h3>${(r.changes||[]).length?`<ul>${r.changes.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}</article>`).join("")}
$("apps-preview").innerHTML=apps.slice(0,6).map(card).join("")||'<div class="empty-state">Приложений пока нет.</div>';reveal();
})();
