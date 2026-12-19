(async function(){
 const cfg=window.SUPABASE_CONFIG||{},notice=document.getElementById("adminCustomerNotice"),content=document.getElementById("adminCustomerContent");
 const say=m=>{notice.textContent=m;};
 if(!window.supabase||!cfg.url||!cfg.anonKey){say("Supabase configuration unavailable.");return;}
 const db=window.supabase.createClient(cfg.url,cfg.anonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 const {data:{session}}=await db.auth.getSession();
 if(!session?.user){say("Admin login ଆବଶ୍ୟକ। ପ୍ରଥମେ Portal ରେ Login କରନ୍ତୁ।");return;}
 const {data:profile,error}=await db.from("profiles").select("role,is_active").eq("id",session.user.id).single();
 if(error||!profile||profile.role!=="admin"||!profile.is_active){say("Access denied. ଏହି Page କେବଳ Admin ପାଇଁ।");return;}
 notice.classList.add("d-none");content.classList.remove("d-none");
 let customers=[];
 document.getElementById("customerLogout").addEventListener("click",async()=>{await db.auth.signOut();location.href="portal.html";});
 document.getElementById("refreshCustomers").addEventListener("click",load);
 document.getElementById("customerSearch").addEventListener("input",e=>render(e.target.value));
 async function load(){
  const body=document.getElementById("customerRows");body.innerHTML='<tr><td colspan="7">Loading customer records…</td></tr>';
  const {data,error}=await db.from("profiles").select("id,full_name,username,contact_email,role,is_active,created_at").order("created_at",{ascending:false});
  if(error){body.innerHTML='<tr><td colspan="7">Customer list ଖୋଲିହେଲା ନାହିଁ। Admin permission / RLS policy ଯାଞ୍ଚ କରନ୍ତୁ।</td></tr>';return;}
  customers=(data||[]).filter(c=>c.role!=="admin");const active=customers.filter(c=>c.is_active).length;
  document.getElementById("customerTotal").textContent=customers.length;document.getElementById("customerActive").textContent=active;document.getElementById("customerInactive").textContent=customers.length-active;render(document.getElementById("customerSearch").value);
 }
 function render(query=""){
  const q=String(query).trim().toLowerCase(),rows=customers.filter(c=>[c.full_name,c.username,c.contact_email].some(v=>String(v||"").toLowerCase().includes(q))),body=document.getElementById("customerRows");
  document.getElementById("customerResultCount").textContent="Showing "+rows.length+" of "+customers.length+" customers";
  if(!rows.length){body.innerHTML='<tr><td colspan="7">No customer records found.</td></tr>';return;}
  body.innerHTML=rows.map(c=>{const joined=c.created_at?new Date(c.created_at).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}):"—",name=esc(c.full_name||"Customer"),username=esc(c.username||"—"),email=esc(c.contact_email||"Not provided");
   return '<tr><td><div class="customer-identity"><span class="customer-avatar">'+esc((c.full_name||c.username||"C").trim().charAt(0).toUpperCase())+'</span><strong>'+name+'</strong></div></td><td><span class="customer-id-chip">'+username+'</span></td><td><span class="customer-email">'+email+'</span></td><td><span class="customer-date">'+joined+'</span></td><td><span class="customer-role-chip">'+(c.role==="retailer"?"RETAILER":"CUSTOMER")+'</span></td><td><span class="status-pill '+(c.is_active?"active":"inactive")+'">'+(c.is_active?"Active":"Inactive")+'</span></td><td><div class="customer-actions"><button class="customer-role-toggle" data-id="'+esc(c.id)+'" data-role="'+esc(c.role)+'">'+(c.role==="retailer"?"Set Customer":"Make Retailer")+'</button><button class="customer-toggle '+(c.is_active?"disable":"enable")+'" data-id="'+esc(c.id)+'" data-active="'+c.is_active+'">'+(c.is_active?"Deactivate":"Activate")+'</button><button class="customer-delete" data-id="'+esc(c.id)+'" data-name="'+esc(c.full_name||c.username||"Customer")+'" aria-label="Delete customer"><i class="bi bi-trash3"></i></button></div></td></tr>';
  }).join("");
  body.querySelectorAll(".customer-role-toggle").forEach(b=>b.addEventListener("click",async()=>{const next=b.dataset.role==="retailer"?"customer":"retailer";if(!window.confirm("ଏହି account ର role "+next.toUpperCase()+" କରିବେ କି?"))return;b.disabled=true;const {error}=await db.from("profiles").update({role:next}).eq("id",b.dataset.id);document.getElementById("customerMessage").textContent=error?"Role update failed: "+error.message:"Account role "+next.toUpperCase()+" କରାଗଲା।";if(!error)await load();else b.disabled=false;}));
  body.querySelectorAll(".customer-toggle").forEach(b=>b.addEventListener("click",async()=>{if(!b.dataset.id)return;const next=b.dataset.active!=="true";b.disabled=true;const {error}=await db.from("profiles").update({is_active:next}).eq("id",b.dataset.id);document.getElementById("customerMessage").textContent=error?"Update failed: "+error.message:"Customer account "+(next?"Activated.":"Deactivated.");if(!error)await load();else b.disabled=false;}));
  body.querySelectorAll(".customer-delete").forEach(b=>b.addEventListener("click",async()=>{if(!window.confirm("Customer "+b.dataset.name+" ଙ୍କ Account ସ୍ଥାୟୀ ଭାବେ Delete କରିବେ କି?"))return;b.disabled=true;const {error}=await db.rpc("admin_delete_customer",{target_user_id:b.dataset.id});document.getElementById("customerMessage").textContent=error?"Delete failed: "+error.message:"Customer account Deleted.";if(!error)await load();else b.disabled=false;}));
 }
 function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
 await load();
})();