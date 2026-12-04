(async()=>{const {getApps,card,reveal}=BPS;const a=await getApps();
document.getElementById("apps-grid").innerHTML=a.map(card).join("")||'<div class="empty-state">Приложений пока нет.</div>';reveal();})();
