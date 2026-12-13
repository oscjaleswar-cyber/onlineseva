const APP = { data: null, modal: null, allServices: [], elements: {}, supabase: null, profile: null, user: null, customers: [], smartPrintWindow: null };

 document.addEventListener("DOMContentLoaded", async () => {
  APP.elements = {
    html: document.documentElement,
    serviceContainer: document.getElementById("serviceContainer"),
    categoryNav: document.getElementById("categoryNav"),
    search: document.getElementById("serviceSearch"),
    clearSearch: document.getElementById("clearSearch"),
    searchResultText: document.getElementById("searchResultText"),
    noResults: document.getElementById("noResults"),
    serviceCount: document.getElementById("serviceCount"),
    backToTop: document.getElementById("backToTop"),
    progress: document.getElementById("topProgress")
  };
  initTheme();
  bindGlobalEvents();
  bindAuthForms();
  const cfg = window.SUPABASE_CONFIG || {};
  if (!window.supabase || !cfg.url || !cfg.anonKey || cfg.url.includes("YOUR_") || cfg.anonKey.includes("YOUR_")) {
    document.getElementById("supabaseSetupWarning")?.classList.remove("d-none");
    showAuthNotice("Supabase configuration ଏପର୍ଯ୍ୟନ୍ତ ହୋଇନାହିଁ। README ର Setup Guide ଦେଖନ୍ତୁ।", "error");
    return;
  }
  APP.supabase = window.supabase.createClient(cfg.url, cfg.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  APP.supabase.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY") {
      document.getElementById("authGate")?.classList.remove("d-none");
      document.getElementById("portalApp")?.classList.add("d-none");
      setTimeout(() => showAuthForm("updatePassword"), 0);
    } else if (session?.user) setTimeout(() => enterPortal(session.user), 0);
    else showAuthGate();
  });
  const { data: { session } } = await APP.supabase.auth.getSession();
  if (session?.user) await enterPortal(session.user); else showAuthGate();
});

function bindAuthForms() {
  document.getElementById("showRegister")?.addEventListener("click", () => showAuthForm("register"));
  document.getElementById("showForgot")?.addEventListener("click", () => showAuthForm("forgot"));
  document.getElementById("showLoginFromRegister")?.addEventListener("click", () => showAuthForm("login"));
  document.getElementById("showLoginFromForgot")?.addEventListener("click", () => showAuthForm("login"));
  document.getElementById("loginForm")?.addEventListener("submit", loginCustomer);
  document.getElementById("registerForm")?.addEventListener("submit", registerCustomer);
  document.getElementById("forgotForm")?.addEventListener("submit", sendPasswordReset);
  document.getElementById("updatePasswordForm")?.addEventListener("submit", updatePassword);
  document.getElementById("openSmartPrintModule")?.addEventListener("click", openSmartPrintModule);
  document.getElementById("openSmartPrintAdmin")?.addEventListener("click", openSmartPrintAdmin);
  window.addEventListener("message", async event => {
    if (event.origin !== "https://smartprint-643.pages.dev" || event.source !== APP.smartPrintWindow) return;
    if (event.data?.type === "SMARTPRINT_RETURN") {
      APP.smartPrintWindow = null;
      window.focus();
      return;
    }
    if (event.data?.type === "SMARTPRINT_SSO_READY" && APP.profile?.role === "admin") {
      const { data, error } = await APP.supabase.auth.getSession();
      const accessToken = data?.session?.access_token;
      if (error || !accessToken) {
        try { event.source.postMessage({ type: "ONLINE_SEVA_SSO_ERROR" }, event.origin); } catch {}
        return;
      }
      event.source.postMessage({ type: "ONLINE_SEVA_ADMIN_SSO", accessToken }, event.origin);
    }
  });
  document.getElementById("logoutButton")?.addEventListener("click", async () => {
    const child = APP.smartPrintWindow;
    if (child && !child.closed) {
      try { child.postMessage({ type: "ONLINE_SEVA_LOGOUT" }, "https://smartprint-643.pages.dev"); } catch {}
      window.setTimeout(() => { try { if (!child.closed) child.close(); } catch {} }, 1200);
    }
    await APP.supabase?.auth.signOut();
  });
  document.getElementById("refreshCustomers")?.addEventListener("click", loadCustomers);
  document.getElementById("cmsTab")?.addEventListener("click",()=>showAdminTab("cms"));
  bindServiceManager();
  document.getElementById("customerSearch")?.addEventListener("input",e=>renderCustomerRows(e.target.value));
  document.getElementById("cmsSaveButton")?.addEventListener("click", saveCmsContent);
  document.getElementById("cmsReloadButton")?.addEventListener("click", async () => { await loadCmsContent(); renderApp(APP.data); populateCmsForm(); renderServiceManager(); });
  document.getElementById("cmsUploadButton")?.addEventListener("click", uploadCmsAsset);
}


function openSmartPrintWindow(page) {
  const url = `https://smartprint-643.pages.dev/${page}?parentOrigin=${encodeURIComponent(window.location.origin)}`;
  if (APP.smartPrintWindow && !APP.smartPrintWindow.closed) {
    APP.smartPrintWindow.location.href = url;
    APP.smartPrintWindow.focus();
    return;
  }
  const child = window.open(
    url,
    "onlineSevaSmartPrint",
    "popup=yes,width=1440,height=900,resizable=yes,scrollbars=yes"
  );
  if (!child) {
    window.alert("SmartPrint Window ଖୋଲିବା ପାଇଁ ଏହି Website ର Pop-ups Allow କରନ୍ତୁ।");
    return;
  }
  APP.smartPrintWindow = child;
  child.focus();
}

function openSmartPrintModule() {
  openSmartPrintWindow("login.html");
}

function openSmartPrintAdmin() {
  if (APP.profile?.role !== "admin") return;
  openSmartPrintWindow("admin-login.html");
}

function showAuthForm(name) {
  ["loginForm", "registerForm", "forgotForm", "updatePasswordForm"].forEach(id => document.getElementById(id)?.classList.toggle("d-none", id !== `${name}Form`));
  const headings = { login: ["Welcome Back", "Username ଓ Password ଦେଇ ଆପଣଙ୍କ Online Services ଖୋଲନ୍ତୁ।"], register: ["Create Customer Account", "ନିଜର Customer ID ତିଆରି କରି ସମସ୍ତ Service ବ୍ୟବହାର କରନ୍ତୁ।"], forgot: ["Password Help", "Password Reset ପାଇଁ Admin ଙ୍କ ସହିତ ଯୋଗାଯୋଗ କରନ୍ତୁ।"], updatePassword: ["Choose New Password", "ଆପଣଙ୍କ Account ପାଇଁ ନୂଆ Password ସେଟ୍ କରନ୍ତୁ।"] };
  setText("authHeading", headings[name][0]); setText("authSubheading", headings[name][1]); showAuthNotice("");
}

function showAuthNotice(message, type = "success") {
  const box = document.getElementById("authNotice"); if (!box) return;
  box.textContent = message; box.className = message ? `auth-notice ${type}` : "auth-notice d-none";
}

function setFormBusy(form, busy, label) {
  const button = form?.querySelector('button[type="submit"]'); if (!button) return;
  button.disabled = busy; if (busy) { button.dataset.oldText = button.innerHTML; button.textContent = label || "Please wait..."; }
  else if (button.dataset.oldText) { button.innerHTML = button.dataset.oldText; delete button.dataset.oldText; }
}

async function loginCustomer(event) {
  event.preventDefault(); const form = event.currentTarget; setFormBusy(form, true, "Logging in..."); showAuthNotice("");
  try {
    const loginValue = document.getElementById("loginUsername").value.trim();
    const password = document.getElementById("loginPassword").value;
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginValue);
    const username = normalizeUsername(loginValue);
    if (!isEmail && !isValidUsername(username)) throw new Error("Username କିମ୍ବା Admin Email ID ଠିକ୍ ଭାବେ ଲେଖନ୍ତୁ।");
    const loginEmail = isEmail ? loginValue.toLowerCase() : usernameToAuthEmail(username);
    const { error } = await APP.supabase.auth.signInWithPassword({ email: loginEmail, password }); if (error) throw error;
  } catch (e) { showAuthNotice(authError(e), "error"); }
  finally { setFormBusy(form, false); }
}

async function registerCustomer(event) {
  event.preventDefault(); const form = event.currentTarget; setFormBusy(form, true, "Creating account..."); showAuthNotice("");
  try {
    const full_name = document.getElementById("registerName").value.trim(); const username = normalizeUsername(document.getElementById("registerUsername").value); const contact_email = document.getElementById("registerContactEmail").value.trim(); const password = document.getElementById("registerPassword").value;
    if (!isValidUsername(username)) throw new Error("Username 4-30 ଅକ୍ଷର ହେବା ଦରକାର। କେବଳ English letter, number, dot, underscore, hyphen ବ୍ୟବହାର କରନ୍ତୁ।");
    if (password.length < 8) throw new Error("Password ଅତିକମରେ 8 ଅକ୍ଷର ରଖନ୍ତୁ।");
    const { data, error } = await APP.supabase.auth.signUp({ email: usernameToAuthEmail(username), password, options: { data: { full_name, username, contact_email } } });
    if (error) throw error;
    if (data.session) showAuthNotice(`Registration ସଫଳ! ଆପଣଙ୍କ Customer ID: ${username} । ଏହାକୁ ସୁରକ୍ଷିତ ରଖନ୍ତୁ।`);
    else showAuthNotice("Account ତିଆରି ହୋଇଛି। Supabase Email Confirmation OFF କରିଛନ୍ତି କି ଯାଞ୍ଚ କରନ୍ତୁ; Admin ସହିତ ଯୋଗାଯୋଗ କରନ୍ତୁ।");
  } catch (e) { showAuthNotice(authError(e), "error"); }
  finally { setFormBusy(form, false); }
}

async function sendPasswordReset(event) {
  event.preventDefault();
  showAuthNotice("Username-based Login ରେ self-service Email Reset ଉପଲବ୍ଧ ନାହିଁ। ଆପଣଙ୍କ Customer ID କହି Admin ଙ୍କଠାରୁ Password Reset କରାନ୍ତୁ।", "error");
}

async function updatePassword(event) {
  event.preventDefault(); const form = event.currentTarget; setFormBusy(form, true, "Updating..."); showAuthNotice("");
  try {
    const password = document.getElementById("newPassword").value;
    const confirm = document.getElementById("confirmNewPassword").value;
    if (password !== confirm) throw new Error("ଦୁଇଟି Password ମେଳ ଖାଉନାହିଁ।");
    const { error } = await APP.supabase.auth.updateUser({ password }); if (error) throw error;
    showAuthNotice("Password ସଫଳତାର ସହିତ ବଦଳିଗଲା। ଏବେ Login କରନ୍ତୁ।");
    await APP.supabase.auth.signOut(); showAuthForm("login"); showAuthNotice("Password ସଫଳତାର ସହିତ ବଦଳିଗଲା। ନୂଆ Password ଦେଇ Login କରନ୍ତୁ।");
  } catch (e) { showAuthNotice(authError(e), "error"); }
  finally { setFormBusy(form, false); }
}

function normalizeUsername(value) { return String(value || "").trim().toLowerCase(); }
function isValidUsername(value) { return /^[a-z0-9._-]{4,30}$/.test(value); }
// Supabase Auth accepts email/password. A reserved synthetic address maps each username to a unique Auth identity.
// Email confirmation MUST be disabled for this username-only login design.
function usernameToAuthEmail(username) { return `${username}@login.onlinesevajls.com`; }

function authError(error) {
  const msg = String(error?.message || "Something went wrong");
  if (/invalid login credentials/i.test(msg)) return "Username କିମ୍ବା Password ଠିକ୍ ନୁହେଁ। ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।";
  if (/email not confirmed/i.test(msg)) return "Supabase ର Email Confirmation OFF କରନ୍ତୁ। Username Login ପାଇଁ ଏହା ଆବଶ୍ୟକ।";
  if (/already registered/i.test(msg)) return "ଏହି Username ପୂର୍ବରୁ ବ୍ୟବହୃତ ହୋଇଛି। ଅନ୍ୟ Username ବାଛନ୍ତୁ।";
  return msg;
}

function showAuthGate() {
  APP.profile = null;
  APP.user = null;
  document.getElementById("authGate")?.classList.remove("d-none");
  document.getElementById("portalApp")?.classList.add("d-none");
  document.getElementById("adminPanel")?.classList.add("d-none");
  document.getElementById("contentAdminPanel")?.classList.add("d-none");
  document.getElementById("adminWorkspace")?.classList.add("d-none");
  showAuthForm("login");
}

async function enterPortal(user) {
  if (!APP.supabase || !user) return;
  try {
    // Hide privileged panels before checking the new session's database role.
    document.getElementById("contentAdminPanel")?.classList.add("d-none");
    document.getElementById("adminWorkspace")?.classList.add("d-none");
    const { data: profile, error } = await APP.supabase.from("profiles").select("id, full_name, username, contact_email, role, is_active").eq("id", user.id).single();
    if (error) throw error;
    if (!profile.is_active) { await APP.supabase.auth.signOut(); setTimeout(() => showAuthNotice("ଆପଣଙ୍କ Account ବର୍ତ୍ତମାନ Inactive ଅଛି। Admin ସହିତ ଯୋଗାଯୋଗ କରନ୍ତୁ।", "error"), 100); return; }
    APP.user = user; APP.profile = profile;
    const isAdmin = profile.role === "admin";
    document.getElementById("authGate")?.classList.add("d-none");
    document.getElementById("portalApp")?.classList.remove("d-none");
    setText("signedInName", profile.username ? `${profile.full_name || "Customer"} (${profile.username})` : (profile.full_name || user.email || "Customer"));
    setText("signedInRole", isAdmin ? "ADMIN" : "CUSTOMER");
    document.getElementById("contentAdminPanel")?.classList.add("d-none");
    document.getElementById("adminWorkspace")?.classList.toggle("d-none", !isAdmin);
    if (isAdmin) showAdminTab("cms");
    if (!APP.data) {
      const response = await fetch("data/services.json", { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      APP.data = await response.json();
    }
    // Public site content is loaded for rendering; the CMS editor itself remains admin-only.
    await loadCmsContent();
    renderApp(APP.data);
    if (isAdmin) { populateCmsForm(); renderServiceManager(); }
  } catch (e) {
    console.error(e);
    await APP.supabase.auth.signOut();
    showAuthNotice("Customer Profile ମିଳିଲା ନାହିଁ। Supabase SQL Setup ସଠିକ୍ କରନ୍ତୁ।", "error");
  }
}

async function loadCustomers() {
  const body=document.getElementById("customerRows"),msg=document.getElementById("adminMessage");
  if(!body||APP.profile?.role!=="admin")return;
  body.innerHTML='<tr><td colspan="6" class="customer-empty">Loading customer records…</td></tr>';
  if(msg)msg.textContent="";
  const {data,error}=await APP.supabase.from("profiles").select("id,full_name,username,contact_email,role,is_active,created_at").order("created_at",{ascending:false});
  if(error){body.innerHTML='<tr><td colspan="6" class="customer-empty">Customer list ଖୋଲିହେଲା ନାହିଁ। Admin permission / RLS policy ଯାଞ୍ଚ କରନ୍ତୁ।</td></tr>';return;}
  APP.customers=(data||[]).filter(c=>c.role!=="admin");
  const active=APP.customers.filter(c=>c.is_active).length;
  setText("customerTotal",APP.customers.length);setText("customerActive",active);setText("customerInactive",APP.customers.length-active);
  renderCustomerRows(document.getElementById("customerSearch")?.value||"");
}
function renderCustomerRows(query=""){
 const body=document.getElementById("customerRows");if(!body||APP.profile?.role!=="admin")return;
 const q=String(query).trim().toLowerCase();
 const rows=APP.customers.filter(c=>[c.full_name,c.username,c.contact_email].some(v=>String(v||"").toLowerCase().includes(q)));
 setText("customerResultCount",`Showing ${rows.length} of ${APP.customers.length} customers`);
 if(!rows.length){body.innerHTML='<tr><td colspan="6" class="customer-empty">No customer records found.</td></tr>';return;}
 body.innerHTML=rows.map(c=>{
  const joined=c.created_at?new Date(c.created_at).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}):"—";
  const name=escapeHtml(c.full_name||"Customer"),username=escapeHtml(c.username||"—"),email=escapeHtml(c.contact_email||"Not provided");
  return `<tr><td><div class="customer-identity"><span class="customer-avatar">${escapeHtml((c.full_name||c.username||"C").trim().charAt(0).toUpperCase())}</span><strong>${name}</strong></div></td><td><span class="customer-id-chip">${username}</span></td><td><span class="customer-email">${email}</span></td><td><span class="customer-date">${joined}</span></td><td><span class="status-pill ${c.is_active?"active":"inactive"}"><i class="bi ${c.is_active?"bi-check-circle-fill":"bi-pause-circle-fill"}"></i> ${c.is_active?"Active":"Inactive"}</span></td><td><div class="customer-actions"><button class="customer-toggle ${c.is_active?"disable":"enable"}" data-id="${escapeAttr(c.id)}" data-active="${c.is_active?"true":"false"}">${c.is_active?"Deactivate":"Activate"}</button><button class="customer-delete" data-id="${escapeAttr(c.id)}" data-name="${escapeAttr(c.full_name||c.username||"Customer")}" aria-label="Delete customer"><i class="bi bi-trash3"></i></button></div></td></tr>`;
 }).join("");
 body.querySelectorAll(".customer-toggle").forEach(b=>b.addEventListener("click",()=>updateCustomerStatus(b.dataset.id,b.dataset.active!=="true")));
 body.querySelectorAll(".customer-delete").forEach(b=>b.addEventListener("click",()=>deleteCustomer(b.dataset.id,b.dataset.name)));
}
function showAdminTab(tab){
 if(APP.profile?.role!=="admin")return;
 document.getElementById("contentAdminPanel")?.classList.remove("d-none");
 document.getElementById("cmsTab")?.classList.add("active");
 document.getElementById("cmsTab")?.setAttribute("aria-selected","true");
 populateCmsForm();
 renderServiceManager();
}

async function updateCustomerStatus(id, is_active) {
  const { error } = await APP.supabase.from("profiles").update({ is_active }).eq("id", id);
  const msg = document.getElementById("adminMessage"); msg.textContent = error ? `Update failed: ${error.message}` : `Customer account ${is_active ? "Activated" : "Deactivated"}.`;
  if (!error) await loadCustomers();
}

async function deleteCustomer(id, customerName) {
  if (APP.profile?.role !== "admin") return;
  const confirmed = window.confirm(`"${customerName}" ଙ୍କ Customer Account ସ୍ଥାୟୀ ଭାବେ Delete କରିବେ କି? ଏହା ପୁଣି ଫେରାଇ ଆଣିହେବ ନାହିଁ।`);
  if (!confirmed) return;
  const msg = document.getElementById("adminMessage");
  msg.textContent = "Deleting customer account...";
  const { error } = await APP.supabase.rpc("admin_delete_customer", { target_user_id: id });
  if (error) {
    msg.textContent = `Delete failed: ${error.message}. Supabase ର customer-delete-function.sql migration ଚଲାଇଛନ୍ତି କି ଯାଞ୍ଚ କରନ୍ତୁ।`;
    return;
  }
  msg.textContent = `Customer "${customerName}" ସଫଳତାର ସହିତ Delete ହୋଇଛନ୍ତି।`;
  await loadCustomers();
}



function bindServiceManager(){
 const ids=["smCategory","smExisting","smName","smId","smDescription","smIcon","smImage","smLink","smBadge","smTags","smEnabled"];
 document.getElementById("smCategory")?.addEventListener("change",()=>{clearServiceForm();renderServiceManager();});
 document.getElementById("smAddCategory")?.addEventListener("click",addServiceCategory);
 document.getElementById("smExisting")?.addEventListener("change",loadServiceIntoForm);
 document.getElementById("smAddButton")?.addEventListener("click",()=>saveServiceToDraft("add"));
 document.getElementById("smUpdateButton")?.addEventListener("click",()=>saveServiceToDraft("update"));
 document.getElementById("smDeleteButton")?.addEventListener("click",deleteServiceFromDraft);
 document.getElementById("smClearButton")?.addEventListener("click",clearServiceForm);
 document.getElementById("smSaveButton")?.addEventListener("click",saveCmsContent);
 document.getElementById("smList")?.addEventListener("click",e=>{const item=e.target.closest("[data-service-id]");if(item){const sel=document.getElementById("smExisting");if(sel){sel.value=item.dataset.serviceId;loadServiceIntoForm();}}});
}
function addServiceCategory(){
 if(APP.profile?.role!=="admin")return;
 const input=document.getElementById("smNewCategory"),title=input?.value.trim();if(!title){setText("smMessage","ନୂଆ Category ର ନାମ ଦିଅନ୍ତୁ।");return;}
 const id=title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");if(!id){setText("smMessage","Category ID ପାଇଁ English ଅକ୍ଷର/number ବ୍ୟବହାର କରନ୍ତୁ।");return;}
 if(APP.data.categories.some(c=>c.id===id)){setText("smMessage","ଏହି Category ପୂର୍ବରୁ ଅଛି।");return;}
 APP.data.categories.push({id,title,subtitle:"",accent:"#2563eb",services:[]});syncServiceJson();if(input)input.value="";renderServiceManager();document.getElementById("smCategory").value=id;renderServiceManager();setText("smMessage","Category draft ତିଆରି ହୋଇଛି। Save Services to Website କ୍ଲିକ୍ କରନ୍ତୁ।");
}
function renderServiceManager(){
 if(APP.profile?.role!=="admin"||!APP.data?.categories)return;
 const cat=document.getElementById("smCategory"),existing=document.getElementById("smExisting"),list=document.getElementById("smList");if(!cat||!existing||!list)return;
 const currentCat=cat.value,currentId=existing.value;
 cat.innerHTML=APP.data.categories.map(c=>'<option value="'+escapeAttr(c.id)+'">'+escapeHtml(c.title)+'</option>').join("");
 if(currentCat&&APP.data.categories.some(c=>c.id===currentCat))cat.value=currentCat;
 const category=APP.data.categories.find(c=>c.id===cat.value)||APP.data.categories[0];
 const services=category?.services||[];
 existing.innerHTML='<option value="">＋ New Service</option>'+services.map(s=>'<option value="'+escapeAttr(s.id)+'">'+escapeHtml(s.name)+'</option>').join("");
 if(currentId&&services.some(s=>s.id===currentId))existing.value=currentId;
 list.innerHTML=services.map(s=>'<button type="button" class="service-manager-item" data-service-id="'+escapeAttr(s.id)+'"><span class="service-manager-icon">'+(s.image?'<img src="'+escapeAttr(s.image)+'" alt="">':escapeHtml(s.icon||"🔧"))+'</span><span><strong>'+escapeHtml(s.name)+'</strong><small>'+(s.enabled===false?"Hidden":"Visible")+' · '+escapeHtml(s.id)+'</small></span><i class="bi bi-chevron-right"></i></button>').join("")||'<p class="service-manager-empty">No services in this category.</p>';
 setText("smCount",services.length+" services");
}
function loadServiceIntoForm(){
 const cat=document.getElementById("smCategory")?.value,id=document.getElementById("smExisting")?.value;
 const service=(APP.data.categories.find(c=>c.id===cat)?.services||[]).find(s=>s.id===id);
 if(!service){clearServiceForm(false);return;}
 document.getElementById("smName").value=service.name||"";
 document.getElementById("smId").value=service.id||"";
 document.getElementById("smDescription").value=service.description||"";
 document.getElementById("smIcon").value=service.icon||"";
 document.getElementById("smImage").value=service.image||"";
 document.getElementById("smLink").value=service.officialUrl&&service.officialUrl!=="#" ? service.officialUrl : "";
 document.getElementById("smBadge").value=service.badge||"";
 document.getElementById("smTags").value=(service.tags||[]).join(", ");
 document.getElementById("smEnabled").checked=service.enabled!==false;
 setText("smMessage","Selected service loaded. Update କିମ୍ବା Delete କରନ୍ତୁ।");
}
function clearServiceForm(clearSelect=true){
 ["smName","smId","smDescription","smIcon","smImage","smLink","smTags"].forEach(id=>{const el=document.getElementById(id);if(el)el.value="";});
 const badge=document.getElementById("smBadge");if(badge)badge.value="";
 const enabled=document.getElementById("smEnabled");if(enabled)enabled.checked=true;
 if(clearSelect){const s=document.getElementById("smExisting");if(s)s.value="";}
 setText("smMessage","");
}
function syncServiceJson(){const field=document.getElementById("cmsServicesJson");if(field)field.value=JSON.stringify(APP.data.categories,null,2);}
function saveServiceToDraft(mode){
 if(APP.profile?.role!=="admin")return;
 const category=APP.data.categories.find(c=>c.id===document.getElementById("smCategory").value);
 const name=document.getElementById("smName").value.trim(),id=(document.getElementById("smId").value.trim()||name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""));
 if(!category||!name||!id){setText("smMessage","Category, Service Name ଓ Service ID ଦିଅନ୍ତୁ।");return;}
 const link=document.getElementById("smLink").value.trim();
 if(link&&!/^https?:\/\//i.test(link)){setText("smMessage","Official Link https:// କିମ୍ବା http:// ରୁ ଆରମ୍ଭ ହେବା ଦରକାର।");return;}
 const selected=document.getElementById("smExisting").value;
 const service={id,name,icon:document.getElementById("smIcon").value.trim()||"🔧",description:document.getElementById("smDescription").value.trim(),badge:document.getElementById("smBadge").value,accent:category.accent||"#2563eb",officialUrl:link||"#",image:document.getElementById("smImage").value.trim(),enabled:document.getElementById("smEnabled").checked,whatsappMessage:"Hello Online Solution, I want help with: "+name+".",tags:document.getElementById("smTags").value.split(",").map(x=>x.trim()).filter(Boolean)};
 if(mode==="add"){if(APP.data.categories.some(c=>c.services.some(s=>s.id===id))){setText("smMessage","ଏହି Service ID ପୂର୍ବରୁ ଅଛି। ଅନ୍ୟ ID ଦିଅନ୍ତୁ।");return;}category.services.push(service);}
 else{const index=category.services.findIndex(s=>s.id===selected);if(index<0){setText("smMessage","ପ୍ରଥମେ Existing Service ବାଛନ୍ତୁ।");return;}if(id!==selected&&APP.data.categories.some(c=>c.services.some(s=>s.id===id))){setText("smMessage","ଏହି Service ID ଅନ୍ୟ Service ରେ ବ୍ୟବହୃତ ହୋଇଛି।");return;}category.services[index]=service;}
 syncServiceJson();renderServiceManager();document.getElementById("smExisting").value=id;loadServiceIntoForm();setText("smMessage","Draft update ହୋଇଛି। Website ରେ live କରିବାକୁ Save Services to Website କ୍ଲିକ୍ କରନ୍ତୁ।");
}
function deleteServiceFromDraft(){
 if(APP.profile?.role!=="admin")return;
 const category=APP.data.categories.find(c=>c.id===document.getElementById("smCategory").value),id=document.getElementById("smExisting").value;
 if(!category||!id){setText("smMessage","Delete ପାଇଁ ପ୍ରଥମେ Service ବାଛନ୍ତୁ।");return;}
 if(!window.confirm("ଏହି Service କୁ Website ରୁ Delete କରିବେ କି?"))return;
 category.services=category.services.filter(s=>s.id!==id);syncServiceJson();clearServiceForm();renderServiceManager();setText("smMessage","Service draft ରୁ Delete ହୋଇଛି। Live କରିବାକୁ Save Services to Website କ୍ଲିକ୍ କରନ୍ତୁ।");
}

async function loadCmsContent() {
  try {
    const {data,error}=await APP.supabase.from("site_content").select("config,categories,banners").eq("id","main").maybeSingle();
    if(error) throw error;
    if(data){
      const old=APP.data.config, next=data.config||{};
      APP.data.config={...old,...next,brand:{...old.brand,...(next.brand||{})},contact:{...old.contact,...(next.contact||{})},hero:{...old.hero,...(next.hero||{})},footer:{...old.footer,...(next.footer||{})},about:{...(old.about||{}),...(next.about||{})},founder:{...(old.founder||{}),...(next.founder||{})},seo:{...(old.seo||{}),...(next.seo||{})}};
      if(Array.isArray(data.categories)&&data.categories.length) APP.data.categories=data.categories;
      APP.data.banners=Array.isArray(data.banners)?data.banners:[];
    }
  }catch(e){console.warn("CMS unavailable; local defaults used.",e.message);APP.data.banners=APP.data.banners||[];}
}
function renderAboutContent(c){
 const a=c.about||{},f=c.founder||{};
 setText("aboutTitle",a.title||"About Online Solution");
 setText("aboutDescription",a.description||"Online Solution provides digital service assistance and online application support.");
 setText("founderName",f.name||"RAJEEB SAHU");setText("founderRole",f.role||"Founder");
 setText("founderBio",f.bio||"Building Online Solution and learning new digital technologies.");
 const img=document.getElementById("founderImage");
 if(img){if(f.image){img.src=f.image;img.classList.remove("d-none");}else img.classList.add("d-none");}
}
function renderSiteNotice(notice){
  const host=document.getElementById("siteNotice");if(!host)return;
  const message=String(notice.text||"").trim();
  if(!message){host.classList.add("d-none");host.textContent="";return;}
  host.textContent=message;
  if(notice.link){const link=document.createElement("a");link.href=notice.link;link.target="_blank";link.rel="noopener";link.textContent=" View details";host.appendChild(link);}
  host.classList.remove("d-none");
}

function renderSiteBanners(banners){
 const host=document.getElementById("promoBanners");if(!host)return;
 const now=Date.now();
 const active=(banners||[]).filter(b=>b&&b.enabled!==false&&(!b.starts_at||new Date(b.starts_at).getTime()<=now)&&(!b.ends_at||new Date(b.ends_at).getTime()>=now));
 host.innerHTML=active.map(b=>{
  let out='<article class="cms-promo-banner">';
  if(b.image_url)out+='<img src="'+escapeAttr(b.image_url)+'" alt="'+escapeAttr(b.title||"Promotion")+'" loading="lazy">';
  out+='<div class="cms-promo-copy"><h2>'+escapeHtml(b.title||"")+'</h2><p>'+escapeHtml(b.subtitle||"")+'</p>';
  if(b.link_url)out+='<a href="'+escapeAttr(b.link_url)+'" target="_blank" rel="noopener">View details</a>';
  return out+'</div></article>';
 }).join("");
 host.classList.toggle("d-none",active.length===0);
}
function applySeoSettings(seo){
 if(seo.title)document.title=seo.title;
 const d=document.querySelector('meta[name="description"]');if(d&&seo.description)d.setAttribute("content",seo.description);
}
function populateCmsForm(){
 if(APP.profile?.role!=="admin"||!APP.data)return;
 const c=APP.data.config||{},b=c.brand||{},h=c.hero||{},p=c.contact||{},a=c.about||{},f=c.founder||{},s=c.seo||{};
 const vals={cmsBrandName:b.name,cmsTagline:b.tagline,cmsLogoText:b.logoText,cmsLogoUrl:b.logoUrl,cmsHeroTitle:h.title,cmsHeroSubtitle:h.subtitle,cmsPhone:p.phone,cmsWhatsapp:p.whatsappNumber,cmsEmail:p.email,cmsFooterNote:(c.footer||{}).note,cmsNoticeText:(c.notice||{}).text,cmsNoticeLink:(c.notice||{}).link,cmsAboutTitle:a.title,cmsAboutText:a.description,cmsFounderName:f.name||"RAJEEB SAHU",cmsFounderRole:f.role||"Founder",cmsFounderBio:f.bio,cmsFounderImage:f.image,cmsSeoTitle:s.title,cmsSeoDescription:s.description};
 Object.keys(vals).forEach(id=>{const el=document.getElementById(id);if(el)el.value=vals[id]||"";});
 const sj=document.getElementById("cmsServicesJson"),bj=document.getElementById("cmsBannersJson");
 if(sj)sj.value=JSON.stringify(APP.data.categories,null,2);if(bj)bj.value=JSON.stringify(APP.data.banners||[],null,2);
}
function cmsVal(id){return document.getElementById(id)?.value?.trim()||"";}
async function saveCmsContent(){
 if(APP.profile?.role!=="admin")return;
 const msg=document.getElementById("cmsMessage");
 try{
  const cats=JSON.parse(document.getElementById("cmsServicesJson").value),banners=JSON.parse(document.getElementById("cmsBannersJson").value);
  if(!Array.isArray(cats)||!Array.isArray(banners))throw new Error("Services ଓ Banners JSON ରେ Array ହେବା ଦରକାର।");
  const c=APP.data.config;
  c.brand={...c.brand,name:cmsVal("cmsBrandName"),tagline:cmsVal("cmsTagline"),logoText:cmsVal("cmsLogoText"),logoUrl:cmsVal("cmsLogoUrl")};
  c.hero={...c.hero,title:cmsVal("cmsHeroTitle"),subtitle:cmsVal("cmsHeroSubtitle")};
  c.contact={...c.contact,phone:cmsVal("cmsPhone"),whatsappNumber:cmsVal("cmsWhatsapp"),email:cmsVal("cmsEmail")};
  c.footer={...c.footer,note:cmsVal("cmsFooterNote")};
   c.notice={text:cmsVal("cmsNoticeText"),link:cmsVal("cmsNoticeLink")};
  c.about={title:cmsVal("cmsAboutTitle"),description:cmsVal("cmsAboutText")};
  c.founder={name:cmsVal("cmsFounderName"),role:cmsVal("cmsFounderRole"),bio:cmsVal("cmsFounderBio"),image:cmsVal("cmsFounderImage")};
  c.seo={title:cmsVal("cmsSeoTitle"),description:cmsVal("cmsSeoDescription")};
  const {error}=await APP.supabase.from("site_content").upsert({id:"main",config:c,categories:cats,banners,updated_at:new Date().toISOString()},{onConflict:"id"});
  if(error)throw error;
  APP.data.categories=cats;APP.data.banners=banners;renderApp(APP.data);renderServiceManager();
  msg.textContent="Website content Save ହେଲା। Live page refresh କଲେ ନୂଆ content ଦେଖାଯିବ।";
 }catch(e){msg.textContent="Save ହୋଇନାହିଁ: "+e.message;}
}
async function uploadCmsAsset(){
 if(APP.profile?.role!=="admin")return;
 const file=document.getElementById("cmsAssetFile")?.files?.[0],msg=document.getElementById("cmsUploadMessage");
 if(!file){msg.textContent="ପ୍ରଥମେ image ବାଛନ୍ତୁ।";return;}
 if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type)){msg.textContent="PNG, JPG, WEBP କିମ୍ବା GIF image ବାଛନ୍ତୁ।";return;}
 if(file.size>5242880){msg.textContent="Image 5 MB ଠାରୁ କମ୍ ହେବା ଦରକାର।";return;}
 const path="uploads/"+Date.now()+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"-");
 const {error}=await APP.supabase.storage.from("site-assets").upload(path,file,{upsert:true,contentType:file.type});
 if(error){msg.textContent="Upload failed: "+error.message;return;}
 const url=APP.supabase.storage.from("site-assets").getPublicUrl(path).data.publicUrl;
 document.getElementById("cmsUploadedUrl").value=url;
 if(!document.getElementById("cmsFounderImage").value)document.getElementById("cmsFounderImage").value=url;
 msg.textContent="Image upload ସଫଳ। URL କୁ ଆବଶ୍ୟକ field ରେ copy କରନ୍ତୁ।";
}

function initTheme() {
  const saved = localStorage.getItem("row-theme");
  const theme = saved || "light";
  APP.elements.html.setAttribute("data-theme", theme);
  updateThemeIcon(theme);
}

function toggleTheme() {
  const current = APP.elements.html.getAttribute("data-theme") || "light";
  const next = current === "dark" ? "light" : "dark";
  APP.elements.html.setAttribute("data-theme", next);
  localStorage.setItem("row-theme", next);
  updateThemeIcon(next);
}

function updateThemeIcon(theme) {
  const button = document.getElementById("themeToggle");
  if (!button) return;
  button.innerHTML = theme === "dark"
    ? '<i class="bi bi-sun-fill"></i>'
    : '<i class="bi bi-moon-stars-fill"></i>';
  button.title = theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
}

function bindGlobalEvents() {
  document.getElementById("themeToggle")?.addEventListener("click", toggleTheme);

  APP.elements.search.addEventListener("input", debounce(() => {
    const query = APP.elements.search.value.trim();
    APP.elements.clearSearch.classList.toggle("d-none", !query);
    filterServices(query);
  }, 120));

  APP.elements.clearSearch.addEventListener("click", () => {
    APP.elements.search.value = "";
    APP.elements.clearSearch.classList.add("d-none");
    filterServices("");
    APP.elements.search.focus();
  });

  window.addEventListener("scroll", () => {
    const scrollTop = window.scrollY;
    const height = document.documentElement.scrollHeight - window.innerHeight;
    const progress = height > 0 ? (scrollTop / height) * 100 : 0;
    APP.elements.progress.style.width = `${progress}%`;
    APP.elements.backToTop.classList.toggle("show", scrollTop > 500);
  }, { passive: true });

  APP.elements.backToTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
}

function renderApp(data) {
  const { config, categories } = data;
  const total = categories.reduce((sum, cat) => sum + cat.services.filter(s => s.enabled !== false).length, 0);
  APP.allServices = categories.flatMap(category => category.services.map(service => ({
    ...service,
    categoryId: category.id,
    categoryTitle: category.title
  })));

  document.title = `${config.brand.name} | Digital Service Portal`;
  setText("brandName", config.brand.name);
  setText("brandTagline", config.brand.tagline);
  const brandMark=document.getElementById("brandMark");
  if(brandMark){brandMark.innerHTML=config.brand.logoUrl?`<img src="${escapeAttr(config.brand.logoUrl)}" alt="">`:escapeHtml(config.brand.logoText||"OSD");}
  const footerMark=document.getElementById("footerMark");
  if(footerMark){footerMark.innerHTML=config.brand.logoUrl?`<img src="${escapeAttr(config.brand.logoUrl)}" alt="">`:escapeHtml(config.brand.logoText||"OSD");}
  setText("footerName", config.brand.name);
  setText("copyrightName", config.brand.name);
  setText("footerPhone", config.contact.phone);
  setText("footerEmail", config.contact.email);
  setText("footerNote", config.footer.note);
  setText("heroTitle", config.hero.title);
  setText("heroSubtitle", config.hero.subtitle);
  APP.elements.search.placeholder = config.hero.searchPlaceholder;
  APP.elements.serviceCount.textContent = `${total}+`;

  const wa = makeWhatsAppLink(config.contact.whatsappNumber, `Hello ${config.brand.name}, I want help with your digital services.`);
  ["topWhatsapp", "heroWhatsapp", "footerWhatsapp", "emptyWhatsapp"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.href = wa;
  });

  setText("year", new Date().getFullYear());
  renderSiteNotice(config.notice||{});
  renderCategoryNav(categories);
  renderCategories(categories);
  renderAboutContent(config);
  renderSiteBanners(data.banners || []);
  applySeoSettings(config.seo || {});
}

function renderCategoryNav(categories) {
  APP.elements.categoryNav.innerHTML = categories.map((cat, index) => `
    <button class="category-tab ${index === 0 ? "active" : ""}" data-category="${escapeAttr(cat.id)}">
      ${escapeHtml(cat.title)}
    </button>
  `).join("");

  APP.elements.categoryNav.querySelectorAll(".category-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      APP.elements.categoryNav.querySelectorAll(".category-tab").forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById(`cat-${tab.dataset.category}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

function renderCategories(categories, query = "") {
  const normalized = query.toLowerCase();
  let visibleCount = 0;

  APP.elements.serviceContainer.innerHTML = categories.map(category => {
    const services = category.services.filter(service => {
      if (service.enabled === false) return false;
      if (!normalized) return true;
      const haystack = `${service.id} ${service.name} ${service.description} ${(service.tags || []).join(" ")} ${category.title}`.toLowerCase();
      return haystack.includes(normalized);
    });

    visibleCount += services.length;
    if (!services.length) return "";

    return `
      <section class="category-block fade-in" id="cat-${escapeAttr(category.id)}" style="--accent:${escapeAttr(categoryColor(category))}">
        <div class="category-heading">
          <span class="category-line"></span>
          <div>
            <h2>${escapeHtml(category.title)}</h2>
            <p>${escapeHtml(category.subtitle || "")}</p>
          </div>
          <span class="category-count">${services.length} services</span>
        </div>
        <div class="service-grid">
          ${services.map(service => serviceCard(service)).join("")}
        </div>
      </section>
    `;
  }).join("");

  APP.elements.serviceContainer.querySelectorAll(".service-card").forEach(card => {
    card.addEventListener("click", () => {
      const service = APP.allServices.find(item => item.id === card.dataset.id);
      if (service) openService(service);
    });
  });

  APP.elements.noResults.classList.toggle("d-none", visibleCount > 0);
  APP.elements.searchResultText.textContent = query
    ? `${visibleCount} matching service${visibleCount === 1 ? "" : "s"} — search by name, category or keyword`
    : `Browse ${visibleCount} services — use search to find anything quickly`;
}

function serviceCard(service) {
  const badge = service.badge
    ? `<span class="service-badge badge-${escapeAttr(service.badge)}">${escapeHtml(service.badge)}</span>`
    : "";
  const priceValue=service.priceText || (service.price!==undefined && service.price!==null && service.price!=="" ? `₹${service.price}` : "");
  const priceMarkup=priceValue?`<div class="service-price">${escapeHtml(priceValue)}</div>`:"";

  const icon = service.image
    ? `<img src="${escapeAttr(service.image)}" alt="" style="width:36px;height:36px;object-fit:contain">`
    : `<span aria-hidden="true">${service.icon || "🔧"}</span>`;

  return `
    <article class="service-card" data-id="${escapeAttr(service.id)}" style="--accent:${escapeAttr(service.accent || "#2563eb")}">
      ${badge}
      <div class="service-icon">${icon}</div>
      <div class="service-name">${escapeHtml(service.name)}</div>
      <div class="service-desc">${escapeHtml(service.description || "")}</div>
      ${priceMarkup}
      <i class="bi bi-arrow-right service-arrow"></i>
    </article>
  `;
}

function openService(service) {
  if (!APP.modal) {
    const modalEl = document.getElementById("serviceModal");
    APP.modal = new bootstrap.Modal(modalEl);
  }

  const category = service.categoryTitle || "Service";
  setText("modalIcon", service.icon || "🔧");
  setText("modalTitle", service.name);
  setText("modalCategory", category);
  setText("modalDescription", service.description || "Online service assistance available.");
  const priceValue=service.priceText || (service.price!==undefined && service.price!==null && service.price!=="" ? `₹${service.price}` : "");
  const priceEl=document.getElementById("modalPrice");if(priceEl){priceEl.textContent=priceValue;priceEl.classList.toggle("d-none",!priceValue);}

  const official = document.getElementById("modalOfficial");
  const whatsapp = document.getElementById("modalWhatsapp");

  if (service.officialUrl && service.officialUrl !== "#") {
    official.href = service.officialUrl;
    official.classList.remove("disabled");
  } else {
    official.href = "#";
    official.classList.add("disabled");
  }

  whatsapp.href = makeWhatsAppLink(
    APP.data.config.contact.whatsappNumber,
    service.whatsappMessage || `Hello ${APP.data.config.brand.name}, I want help with ${service.name}.`
  );

  APP.modal.show();
}

function filterServices(query) {
  renderCategories(APP.data.categories, query);
}

function categoryColor(category) {
  const map = {
    blue: "#0d6efd",
    pink: "#d63384",
    orange: "#fd7e14",
    green: "#20c997",
    purple: "#6f42c1"
  };
  return map[category.accent] || category.accent || "#2563eb";
}

function makeWhatsAppLink(number, message) {
  const clean = String(number || "").replace(/\D/g, "");
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

function showLoadError() {
  APP.elements.serviceContainer.innerHTML = `
    <div class="empty-state">
      <div class="empty-icon"><i class="bi bi-exclamation-triangle"></i></div>
      <h3>Services could not be loaded</h3>
      <p>Please run this website through a web server/hosting. The JSON file is loaded with fetch().</p>
    </div>
  `;
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value ?? "";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value);
}

function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}



document.addEventListener("mousemove", (event) => {
  const card = event.target.closest(".service-card");

  if (!card) return;

  const rect = card.getBoundingClientRect();

  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;

  card.style.setProperty("--mouse-x", `${x}px`);
  card.style.setProperty("--mouse-y", `${y}px`);
});
