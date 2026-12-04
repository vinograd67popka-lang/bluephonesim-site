(()=>{
const cfg=window.BPS_CONFIG||{},$=id=>document.getElementById(id);
const ok=cfg.SUPABASE_URL?.startsWith("https://")&&!cfg.SUPABASE_URL.includes("YOUR-PROJECT")&&cfg.SUPABASE_ANON_KEY&&!cfg.SUPABASE_ANON_KEY.includes("YOUR_");
if(!ok||!window.supabase){$("login-message").textContent="Панель временно недоступна.";return}
const db=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
const safe=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pub=p=>p?db.storage.from("releases").getPublicUrl(p).data.publicUrl:"assets/avatar-placeholder.svg";
function show(s){$("login-panel").classList.toggle("hidden",!!s);$("editor-panel").classList.toggle("hidden",!s);if(s){loadApps();loadReleases()}}
db.auth.getSession().then(({data})=>show(data.session));db.auth.onAuthStateChange((_e,s)=>show(s));
$("login-form").addEventListener("submit",async e=>{e.preventDefault();$("login-message").textContent="Вход…";const{error}=await db.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});$("login-message").textContent=error?"Не удалось войти. Проверь пароль.":""});
$("logout-button").addEventListener("click",()=>db.auth.signOut());
document.querySelectorAll(".tab[data-tab]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".tab[data-tab]").forEach(x=>x.classList.toggle("on",x===b));["apps","releases"].forEach(t=>$("tab-"+t).classList.toggle("hidden",t!==b.dataset.tab))}));
async function upload(file,prefix){if(!file)return null;const ext=(file.name.split(".").pop()||"bin").toLowerCase().replace(/[^a-z0-9]/g,"");const path=`${prefix}/${Date.now()}-${crypto.randomUUID()}.${ext}`;const{error}=await db.storage.from("releases").upload(path,file,{upsert:false,contentType:file.type||"application/octet-stream"});if(error)throw error;return path}
/* ---- Приложения ---- */
let apps=[],editId=null;
const slugify=n=>n.toLowerCase().replace(/[^a-z0-9а-яё]+/gi,"-").replace(/^-|-$/g,"")||"app-"+Date.now();
function resetForm(){editId=null;$("app-form").reset();$("a-sort").value=100;$("a-pub").checked=true;$("app-form-title").textContent="Новое приложение";$("a-cancel").classList.add("hidden")}
$("a-cancel").addEventListener("click",resetForm);
$("app-form").addEventListener("submit",async e=>{e.preventDefault();const btn=$("a-save"),m=$("a-msg");btn.disabled=true;m.textContent="Сохраняю…";
 try{const name=$("a-name").value.trim();
  const row={name,type:$("a-type").value.trim(),version:$("a-version").value.trim()||null,description:$("a-desc").value.trim(),release_notes:$("a-notes").value.trim()||null,download_url:$("a-link").value.trim()||null,published:$("a-pub").checked,sort_order:+$("a-sort").value||100,updated_at:new Date().toISOString()};
  const icon=await upload($("a-icon").files[0],"icons"),apk=await upload($("a-apk").files[0],"apps");if(icon)row.icon_path=icon;if(apk)row.apk_path=apk;
  let r;if(editId)r=await db.from("apps").update(row).eq("id",editId);else{const slug=slugify(name);r=await db.from("apps").insert({...row,slug})}
  if(r.error)throw r.error;m.textContent="Сохранено.";resetForm();await loadApps()}
 catch(err){m.textContent="Ошибка: "+(err.message||"не удалось сохранить")+(/relation .*apps/.test(err.message||"")?" — выполни supabase-migration-apps.sql":"")}finally{btn.disabled=false}});
async function loadApps(){const box=$("app-list"),{data,error}=await db.from("apps").select("*").order("sort_order").order("created_at",{ascending:false});
 if(error){box.textContent="Ошибка: "+error.message+" — выполни supabase-migration-apps.sql в Supabase";return}apps=data||[];
 box.innerHTML=apps.length?apps.map(a=>`<div class="admin-release"><img class="row-icon" src="${safe(pub(a.icon_path))}" alt=""><div><b>${safe(a.name)} ${a.version?"· "+safe(a.version):""}</b><small>${safe(a.type)}</small></div><span class="status ${a.published?"is-live":""}">${a.published?"Опубликовано":"Скрыто"}</span><button class="mini-button" data-act="edit" data-id="${a.id}">Изменить</button><button class="mini-button" data-act="toggle" data-id="${a.id}">${a.published?"Скрыть":"Показать"}</button><button class="mini-button danger" data-act="del" data-id="${a.id}">Удалить</button></div>`).join(""):"Приложений пока нет.";
 box.querySelectorAll("button[data-id]").forEach(b=>b.addEventListener("click",async()=>{const a=apps.find(x=>x.id==b.dataset.id);
  if(b.dataset.act==="edit"){editId=a.id;$("a-name").value=a.name;$("a-type").value=a.type;$("a-version").value=a.version||"";$("a-sort").value=a.sort_order;$("a-desc").value=a.description;$("a-notes").value=a.release_notes||"";$("a-link").value=a.download_url||"";$("a-pub").checked=a.published;$("app-form-title").textContent="Редактирование: "+a.name;$("a-msg").textContent=a.slug==="bluephonesim"?"Название, иконка и описание игры — здесь. Версия, APK и изменения берутся из вкладки «Релизы BluePhoneSIM».":"";$("a-cancel").classList.remove("hidden");scrollTo({top:0,behavior:"smooth"});return}
  if(b.dataset.act==="del"){if(!confirm(`Удалить «${a.name}» из каталога? Файлы в хранилище останутся.`))return;const{error}=await db.from("apps").delete().eq("id",a.id);if(error)alert(error.message)}
  else{const{error}=await db.from("apps").update({published:!a.published,updated_at:new Date().toISOString()}).eq("id",a.id);if(error)alert(error.message)}
  await loadApps()}))}
/* ---- Релизы BluePhoneSIM (старая система без изменений) ---- */
$("release-form").addEventListener("submit",async e=>{e.preventDefault();const btn=$("publish-button"),m=$("publish-message");btn.disabled=true;m.textContent="Загружаю и сохраняю…";
 try{const apk=await upload($("apk-file").files[0],"apk"),changes=$("changes").value.split("\n").map(x=>x.trim()).filter(Boolean);
  const{error}=await db.from("releases").insert({version:$("version").value.trim(),description:$("description").value.trim(),changes,apk_path:apk,published:$("publish-now").checked});if(error)throw error;
  m.textContent="Публикация сохранена.";$("release-form").reset();$("publish-now").checked=true;await loadReleases()}catch(err){m.textContent="Ошибка: "+(err.message||"не удалось сохранить")}finally{btn.disabled=false}});
async function loadReleases(){const box=$("admin-release-list"),{data,error}=await db.from("releases").select("id,version,description,published,created_at").order("created_at",{ascending:false}).limit(30);
 if(error){box.textContent=error.message;return}
 box.innerHTML=data?.length?data.map(r=>`<div class="admin-release"><div><b>${safe(r.version)}</b><small>${safe(r.description)}</small></div><span class="status ${r.published?"is-live":""}">${r.published?"Опубликовано":"Черновик"}</span><button class="mini-button" data-id="${r.id}" data-published="${r.published}">${r.published?"Снять":"Опубликовать"}</button><button class="mini-button danger" data-del="${r.id}">Удалить</button></div>`).join(""):"Пока нет публикаций.";
 box.querySelectorAll("button[data-published]").forEach(b=>b.addEventListener("click",async()=>{b.disabled=true;const{error}=await db.from("releases").update({published:b.dataset.published!=="true"}).eq("id",b.dataset.id);if(error)alert(error.message);await loadReleases()}));
 box.querySelectorAll("button[data-del]").forEach(b=>b.addEventListener("click",async()=>{if(!confirm("Удалить эту публикацию? APK-файл в хранилище останется."))return;const{error}=await db.from("releases").delete().eq("id",b.dataset.del);if(error)alert(error.message+" — выполни supabase-migration-apps.sql");await loadReleases()}))}
})();
