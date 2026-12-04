(() => {
  const cfg = window.BPS_CONFIG || {};
  const configured = cfg.SUPABASE_URL?.startsWith("https://") && !cfg.SUPABASE_URL.includes("YOUR-PROJECT") && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes("YOUR_");
  document.getElementById("year").textContent = new Date().getFullYear();
  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
    }), { threshold: 0.12 });
    revealItems.forEach(item => observer.observe(item));
  } else revealItems.forEach(item => item.classList.add("is-visible"));
  if (!configured || !window.supabase) return;
  const db = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  async function load() {
    const { data, error } = await db.from("releases").select("*").eq("published", true).order("created_at", {ascending:false}).limit(30);
    if (error || !data?.length) return;
    const latest = data[0];
    document.getElementById("download-title").textContent = `BluePhoneSIM ${latest.version}`;
    document.getElementById("download-description").textContent = latest.description || "Последняя версия игры.";
    document.getElementById("version-label").textContent = `Версия ${latest.version}`;
    document.getElementById("release-date").textContent = new Date(latest.created_at).toLocaleDateString("ru-RU");
    if (latest.apk_path) {
      const { data: urlData } = db.storage.from("releases").getPublicUrl(latest.apk_path);
      const link = document.getElementById("apk-link"); link.href = urlData.publicUrl; link.textContent = "Скачать APK ↓"; link.classList.remove("disabled"); link.removeAttribute("aria-disabled");
    }
    document.getElementById("updates-list").innerHTML = data.map(r => `<article class="update-item"><div class="update-meta"><b>${esc(r.version)}</b><span>${new Date(r.created_at).toLocaleDateString("ru-RU")}</span></div><h3>${esc(r.description)}</h3>${(r.changes || []).length ? `<ul>${r.changes.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>` : ""}</article>`).join("");
  }
  load();
})();
