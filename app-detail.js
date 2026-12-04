(async()=>{const {getApps,getUpdates,upd,reveal,esc,url,date}=BPS,el=document.getElementById("app-detail");
const id=new URLSearchParams(location.search).get("id"),a=(await getApps()).find(x=>x.slug===id);
if(!a){el.innerHTML='<div class="empty-state">Приложение не найдено.</div>';return}
document.title=`${a.name} — BPS dw`;const hist=await getUpdates(a.slug,30);
el.innerHTML=`<div class="detail-head"><img class="app-icon big" src="${esc(a.icon)}" alt=""><div><span class="chip">${esc(a.type)}</span><h1>${esc(a.name)}</h1><small class="muted">${a.version?`Версия ${esc(a.version)} · `:""}${date(a.date)}</small></div></div>
<p class="detail-desc">${esc(a.description)}</p>${a.notes?`<div class="notes"><h3>Что нового</h3><p>${esc(a.notes)}</p></div>`:""}
<div class="hero-actions">${url(a.dl)?`<a class="button button-dark" href="${url(a.dl)}" rel="noopener">Скачать <span>↓</span></a>`:'<span class="muted">Ссылка на скачивание скоро появится</span>'}</div>
${hist.length?`<div class="updates-list" style="margin-top:46px"><h2>История обновлений</h2>${hist.map(u=>upd(u)).join("")}</div>`:""}`;reveal();})();
