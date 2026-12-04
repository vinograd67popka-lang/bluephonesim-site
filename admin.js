(() => {
  const cfg = window.BPS_CONFIG || {};
  const configured = cfg.SUPABASE_URL?.startsWith("https://") && !cfg.SUPABASE_URL.includes("YOUR-PROJECT") && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes("YOUR_");
  const loginPanel = document.getElementById("login-panel"), editor = document.getElementById("editor-panel");
  const loginMsg = document.getElementById("login-message"), publishMsg = document.getElementById("publish-message");
  if (!configured || !window.supabase) { loginMsg.textContent = "Панель временно недоступна. Попробуй позже."; return; }
  const db = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  const $ = id => document.getElementById(id);
  const safe = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function show(session) { loginPanel.classList.toggle("hidden", !!session); editor.classList.toggle("hidden", !session); if(session) loadAdminReleases(); }
  db.auth.getSession().then(({data})=>show(data.session));
  db.auth.onAuthStateChange((_event, session)=>show(session));
  $("login-form").addEventListener("submit", async e => { e.preventDefault(); loginMsg.textContent="Выполняется вход…"; const {error}=await db.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value}); loginMsg.textContent=error ? "Не удалось войти. Проверь пароль и попробуй ещё раз." : ""; });
  $("logout-button").addEventListener("click", async ()=>{ await db.auth.signOut(); });
  async function upload(file, prefix) {
    if (!file) return null;
    const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g,"");
    const path = `${prefix}/${Date.now()}-${crypto.randomUUID()}.${ext}`;
    const {error}=await db.storage.from("releases").upload(path,file,{upsert:false,contentType:file.type || "application/octet-stream"});
    if(error) throw error; return path;
  }
  $("release-form").addEventListener("submit", async e => {
    e.preventDefault(); const btn=$("publish-button"); btn.disabled=true; publishMsg.textContent="Загружаю файлы и сохраняю…";
    try {
      const apk = await upload($("apk-file").files[0], "apk");
      const changes = $("changes").value.split("\n").map(x=>x.trim()).filter(Boolean);
      const {error}=await db.from("releases").insert({version:$("version").value.trim(),description:$("description").value.trim(),changes,apk_path:apk,published:$("publish-now").checked});
      if(error) throw error;
      publishMsg.textContent="Публикация сохранена."; $("release-form").reset(); $("publish-now").checked=true; await loadAdminReleases();
    } catch(err) { publishMsg.textContent="Ошибка: "+(err.message || "не удалось сохранить"); }
    finally { btn.disabled=false; }
  });
  async function loadAdminReleases() {
    const box=$("admin-release-list"); const {data,error}=await db.from("releases").select("id,version,description,published,created_at").order("created_at",{ascending:false}).limit(20);
    if(error){box.textContent=error.message;return;}
    box.innerHTML=data?.length ? data.map(r=>`<div class="admin-release"><div><b>${safe(r.version)}</b><small>${safe(r.description)}</small></div><span class="status ${r.published?"is-live":""}">${r.published?"Опубликовано":"Черновик"}</span><button class="mini-button" data-id="${r.id}" data-published="${r.published}">${r.published?"Снять":"Опубликовать"}</button></div>`).join("") : "Пока нет публикаций.";
    box.querySelectorAll("button[data-id]").forEach(b=>b.addEventListener("click",async()=>{b.disabled=true;const {error}=await db.from("releases").update({published:b.dataset.published!=="true"}).eq("id",b.dataset.id);if(error)alert(error.message);await loadAdminReleases();}));
  }
})();