(()=>{
const cfg=window.BPS_CONFIG||{},$=id=>document.getElementById(id);
const ok=cfg.SUPABASE_URL?.startsWith("https://")&&!cfg.SUPABASE_URL.includes("YOUR-PROJECT")&&cfg.SUPABASE_ANON_KEY&&!cfg.SUPABASE_ANON_KEY.includes("YOUR_");
if(!ok||!window.supabase){$("login-message").textContent="Панель временно недоступна.";return}
const db=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
const safe=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pub=p=>p?db.storage.from("releases").getPublicUrl(p).data.publicUrl:"assets/avatar-placeholder.svg";
function show(s){$("login-panel").classList.toggle("hidden",!!s);$("editor-panel").classList.toggle("hidden",!s);if(s){loadApps();loadReleases();loadVersions()}}
db.auth.getSession().then(({data})=>show(data.session));db.auth.onAuthStateChange((_e,s)=>show(s));
$("login-form").addEventListener("submit",async e=>{e.preventDefault();$("login-message").textContent="Вход…";const{error}=await db.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});$("login-message").textContent=error?"Не удалось войти. Проверь пароль.":""});
$("logout-button").addEventListener("click",()=>db.auth.signOut());
document.querySelectorAll(".tab[data-tab]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".tab[data-tab]").forEach(x=>x.classList.toggle("on",x===b));["apps","releases","versions"].forEach(t=>$("tab-"+t).classList.toggle("hidden",t!==b.dataset.tab))}));
async function upload(file,prefix){if(!file)return null;const ext=(file.name.split(".").pop()||"bin").toLowerCase().replace(/[^a-z0-9]/g,"");const path=`${prefix}/${Date.now()}-${crypto.randomUUID()}.${ext}`;const{error}=await db.storage.from("releases").upload(path,file,{upsert:false,contentType:file.type||"application/octet-stream"});if(error)throw error;return path}
/* ---- Приложения ---- */
let apps=[],editId=null;
const slugify=n=>n.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"app-"+Date.now();
function resetForm(){editId=null;$("a-slug").disabled=false;$("app-form").reset();$("a-sort").value=100;$("a-pub").checked=true;$("app-form-title").textContent="Новое приложение";$("a-cancel").classList.add("hidden")}
$("a-cancel").addEventListener("click",resetForm);
$("app-form").addEventListener("submit",async e=>{e.preventDefault();const btn=$("a-save"),m=$("a-msg");btn.disabled=true;m.textContent="Сохраняю…";
 try{const name=$("a-name").value.trim();
  const row={name,type:$("a-type").value.trim(),version:$("a-version").value.trim()||null,description:$("a-desc").value.trim(),release_notes:$("a-notes").value.trim()||null,download_url:$("a-link").value.trim()||null,published:$("a-pub").checked,sort_order:+$("a-sort").value||100,updated_at:new Date().toISOString()};
  const icon=await upload($("a-icon").files[0],"icons"),apk=await upload($("a-apk").files[0],"apps");if(icon)row.icon_path=icon;if(apk)row.apk_path=apk;
  let r;if(editId)r=await db.from("apps").update(row).eq("id",editId);else{const slug=$("a-slug").value.trim().toLowerCase()||slugify(name);r=await db.from("apps").insert({...row,slug})}
  if(r.error)throw r.error;m.textContent="Сохранено.";resetForm();await loadApps()}
 catch(err){m.textContent="Ошибка: "+(err.message||"не удалось сохранить")+(/relation .*apps/.test(err.message||"")?" — выполни supabase-migration-apps.sql":"")}finally{btn.disabled=false}});
async function loadApps(){const box=$("app-list"),{data,error}=await db.from("apps").select("*").order("sort_order").order("created_at",{ascending:false});
 if(error){box.textContent="Ошибка: "+error.message+" — выполни supabase-migration-apps.sql в Supabase";return}apps=data||[];fillAppSelect();
 box.innerHTML=apps.length?apps.map(a=>`<div class="admin-release"><img class="row-icon" src="${safe(pub(a.icon_path))}" alt=""><div><b>${safe(a.name)} ${a.version?"· "+safe(a.version):""}</b><small>${safe(a.type)} · ID: ${safe(a.slug)}</small></div><span class="status ${a.published?"is-live":""}">${a.published?"Опубликовано":"Скрыто"}</span><button class="mini-button" data-act="edit" data-id="${a.id}">Изменить</button><button class="mini-button" data-act="toggle" data-id="${a.id}">${a.published?"Скрыть":"Показать"}</button><button class="mini-button danger" data-act="del" data-id="${a.id}">Удалить</button></div>`).join(""):"Приложений пока нет.";
 box.querySelectorAll("button[data-id]").forEach(b=>b.addEventListener("click",async()=>{const a=apps.find(x=>x.id==b.dataset.id);
  if(b.dataset.act==="edit"){editId=a.id;$("a-slug").value=a.slug;$("a-slug").disabled=true;$("a-name").value=a.name;$("a-type").value=a.type;$("a-version").value=a.version||"";$("a-sort").value=a.sort_order;$("a-desc").value=a.description;$("a-notes").value=a.release_notes||"";$("a-link").value=a.download_url||"";$("a-pub").checked=a.published;$("app-form-title").textContent="Редактирование: "+a.name;$("a-msg").textContent=a.slug==="bluephonesim"?"Название, иконка и описание игры — здесь. Версия, APK и изменения берутся из вкладки «Релизы BluePhoneSIM».":"";$("a-cancel").classList.remove("hidden");scrollTo({top:0,behavior:"smooth"});return}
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

/* ---- Версии (BPS Update API) ---- */
let vers=[],vEdit=null;
function fillAppSelect(){const s=$("v-app"),c=s.value;s.innerHTML=apps.map(a=>`<option value="${safe(a.slug)}">${safe(a.name)} (${safe(a.slug)})</option>`).join("");if(c)s.value=c}
function vReset(){vEdit=null;$("ver-form").reset();$("v-pub").checked=true;$("v-min").value=1;$("v-app").disabled=false;$("v-title").textContent="Новая версия";$("v-cancel").classList.add("hidden")}
$("v-cancel").addEventListener("click",vReset);
async function syncSite(id){
 const{data}=await db.from("app_versions").select("*").eq("app_id",id).eq("published",true).order("version_code",{ascending:false}).limit(1);const r=data?.[0];if(!r)return;
 await db.from("apps").update({version:r.version,release_notes:r.changelog.join("\n")||null,apk_path:r.apk_path,download_url:r.download_url,updated_at:new Date().toISOString()}).eq("slug",id);
 if(id==="bluephonesim"){const rel={version:r.version,description:r.changelog[0]||"Версия "+r.version,changes:r.changelog.slice(1),apk_path:r.apk_path,published:true};
  const{data:ex}=await db.from("releases").select("id").eq("version",r.version).limit(1);
  if(ex?.length)await db.from("releases").update(rel).eq("id",ex[0].id);else await db.from("releases").insert(rel)}}
$("ver-form").addEventListener("submit",async e=>{e.preventDefault();const btn=$("v-save"),m=$("v-msg");btn.disabled=true;m.textContent="Сохраняю…";
 try{const f=$("v-apk").files[0],apk=await upload(f,"apk"),link=$("v-link").value.trim()||null,code=parseInt($("v-code").value,10),min=parseInt($("v-min").value,10),id=$("v-app").value;
  if(!id)throw new Error("сначала добавь приложение во вкладке «Приложения»");
  if(!(code>0)||!(min>0)||min>code)throw new Error("versionCode и минимальный код — целые числа, минимальный не больше текущего");
  const row={version:$("v-ver").value.trim(),version_code:code,min_version_code:min,force_update:$("v-force").checked,changelog:$("v-log").value.split("\n").map(x=>x.trim()).filter(Boolean),download_url:link,published:$("v-pub").checked};
  const fs=$("v-size").value.trim();if(fs)row.file_size=+fs;else if(f)row.file_size=f.size;
  if(apk)row.apk_path=apk;else if(link)row.apk_path=null;
  const r=vEdit?await db.from("app_versions").update(row).eq("id",vEdit):await db.from("app_versions").insert({...row,app_id:id});
  if(r.error)throw r.error;await syncSite(id);m.textContent="Сохранено. API: /api/updates/"+id;vReset();await loadVersions();await loadApps()}
 catch(err){m.textContent="Ошибка: "+(err.message||"не удалось сохранить")}finally{btn.disabled=false}});
async function loadVersions(){const box=$("ver-list"),{data,error}=await db.from("app_versions").select("*").order("app_id").order("version_code",{ascending:false});
 if(error){box.textContent="Ошибка: "+error.message+" — выполни supabase-migration-api.sql";return}vers=data||[];
 box.innerHTML=vers.length?vers.map(v=>`<div class="admin-release"><div><b>${safe(v.app_id)} · ${safe(v.version)} (${v.version_code})</b><small>мин. ${v.min_version_code}${v.force_update?" · обязательное":""}</small></div><span class="status ${v.published?"is-live":""}">${v.published?"Опубликовано":"Скрыто"}</span><button class="mini-button" data-vact="edit" data-id="${v.id}">Изменить</button><button class="mini-button" data-vact="toggle" data-id="${v.id}">${v.published?"Скрыть":"Показать"}</button><button class="mini-button danger" data-vact="del" data-id="${v.id}">Удалить</button></div>`).join(""):"Версий пока нет.";
 box.querySelectorAll("button[data-vact]").forEach(b=>b.addEventListener("click",async()=>{const v=vers.find(x=>x.id==b.dataset.id),act=b.dataset.vact;
  if(act==="edit"){vEdit=v.id;$("v-app").value=v.app_id;$("v-app").disabled=true;$("v-ver").value=v.version;$("v-code").value=v.version_code;$("v-min").value=v.min_version_code;$("v-size").value=v.file_size??"";$("v-log").value=(v.changelog||[]).join("\n");$("v-link").value=v.download_url||"";$("v-force").checked=v.force_update;$("v-pub").checked=v.published;$("v-title").textContent=`Редактирование: ${v.app_id} ${v.version}`;$("v-cancel").classList.remove("hidden");scrollTo({top:0,behavior:"smooth"});return}
  if(act==="del"){if(!confirm(`Удалить версию ${v.version} (${v.app_id})? APK в хранилище останется.`))return;const{error}=await db.from("app_versions").delete().eq("id",v.id);if(error)alert(error.message)}
  else{const{error}=await db.from("app_versions").update({published:!v.published}).eq("id",v.id);if(error)alert(error.message)}
  await syncSite(v.app_id);await loadVersions()}))}
})();
