/* Online Seva retailer-assisted service payments. No stored-value wallet or fund custody. */
(() => {
  "use strict";
  const state = { supabase: null, profile: null, user: null, shop: null, service: null };
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  const money = (v) => new Intl.NumberFormat("en-IN", { style:"currency", currency:"INR" }).format(Number(v || 0));
  const safeUrl = (value) => { try { const u = new URL(String(value || "")); return ["https:","http:"].includes(u.protocol) ? u.href : ""; } catch { return ""; } };
  const statusLabel = (s) => ({draft:"Draft",submitted:"Submitted for review",verified:"Verified",failed:"Failed",refund_pending:"Refund pending",refunded:"Refund tracked"}[s] || s);

  document.addEventListener("DOMContentLoaded", () => {
    $("retailerShopForm")?.addEventListener("submit", saveShop);
    $("retailerPaymentForm")?.addEventListener("submit", submitPayment);
    $("paymentAdminTab")?.addEventListener("click", () => {
      if (state.profile?.role !== "admin") return;
      $("contentAdminPanel")?.classList.add("d-none");
      $("adminPaymentPanel")?.classList.remove("d-none");
      $("cmsTab")?.classList.remove("active");
      $("paymentAdminTab")?.classList.add("active");
      loadAdminPayments();
    });
    $("cmsTab")?.addEventListener("click", () => {
      $("adminPaymentPanel")?.classList.add("d-none");
      $("paymentAdminTab")?.classList.remove("active");
    });
    $("retailerPaymentHistoryRows")?.addEventListener("click", handleHistoryAction);
    $("adminPaymentRows")?.addEventListener("click", handleAdminAction);
    window.addEventListener("online-seva:portal-ready", (event) => initForPortal(event.detail || {}));
    window.addEventListener("online-seva:open-payment", (event) => openPayment(event.detail?.service));
  });

  async function initForPortal(detail) {
    state.supabase = detail.supabase || null;
    state.profile = detail.profile || null;
    state.user = detail.user || null;
    const isRetailer = state.profile?.role === "retailer";
    const isAdmin = state.profile?.role === "admin";
    $("retailerPaymentWorkspace")?.classList.toggle("d-none", !isRetailer);
    $("paymentAdminTab")?.classList.toggle("d-none", !isAdmin);
    $("adminPaymentPanel")?.classList.add("d-none");
    if (isRetailer) {
      await loadShop();
      await loadRetailerHistory();
    }
    if (isAdmin) await loadAdminPayments();
  }

  async function loadShop() {
    if (!state.supabase || !state.user) return;
    const { data, error } = await state.supabase.from("retailer_shops")
      .select("id,user_id,shop_name,phone,address,status").eq("user_id", state.user.id).maybeSingle();
    if (error) { showMessage("retailerPaymentMessage", "Shop profile load ହୋଇନାହିଁ: " + error.message, true); return; }
    state.shop = data;
    $("retailerShopSetup")?.classList.toggle("d-none", Boolean(data));
    $("retailerPaymentCreate")?.classList.toggle("d-none", !data || data.status !== "active");
    $("retailerShopSummary").textContent = data ? data.shop_name + (data.status !== "active" ? " (Paused)" : "") : "";
  }

  async function saveShop(event) {
    event.preventDefault();
    if (state.profile?.role !== "retailer" || !state.supabase || !state.user) return;
    const button = $("retailerShopSave");
    button.disabled = true;
    try {
      const shop_name = $("retailerShopName").value.trim();
      if (!shop_name) throw new Error("Shop Name ଦିଅନ୍ତୁ।");
      const payload = {
        user_id: state.user.id,
        shop_name,
        phone: $("retailerShopPhone").value.trim() || null,
        address: $("retailerShopAddress").value.trim() || null,
        status: "active"
      };
      const { error } = await state.supabase.from("retailer_shops").insert(payload);
      if (error) throw error;
      showMessage("retailerPaymentMessage", "Shop Profile ସଫଳତାର ସହିତ ସେଭ୍ ହେଲା।");
      await loadShop();
    } catch (error) { showMessage("retailerPaymentMessage", error.message, true); }
    finally { button.disabled = false; }
  }

  function openPayment(service) {
    if (state.profile?.role !== "retailer" || service?.paymentEnabled !== true) return;
    if (!state.shop || state.shop.status !== "active") {
      $("retailerPaymentWorkspace")?.classList.remove("d-none");
      showMessage("retailerPaymentMessage", "ପ୍ରଥମେ Shop Profile ସେଟ୍ ଅପ୍ କରନ୍ତୁ।", true);
      $("retailerShopSetup")?.scrollIntoView({behavior:"smooth",block:"center"});
      return;
    }
    state.service = service || {};
    $("paymentServiceName").textContent = state.service.name || "Government Service";
    $("paymentServiceCategory").textContent = state.service.categoryTitle || "Service";
    const official = safeUrl(state.service.officialUrl);
    const link = $("paymentOfficialPortal");
    link.href = official || "#";
    link.classList.toggle("disabled", !official);
    link.setAttribute("aria-disabled", official ? "false" : "true");
    $("paymentOfficialHint").textContent = official
      ? "Official portal ନୂଆ tab ରେ ଖୋଲନ୍ତୁ, ସେଠାରେ Retailer ନିଜେ payment କରି ଫେରନ୍ତୁ।"
      : "ଏହି service ପାଇଁ Official Portal Link ଯୋଡ଼ାଯାଇନାହିଁ। Admin ଠାରୁ verified link ଯାଞ୍ଚ କରନ୍ତୁ।";
    $("retailerPaymentForm")?.reset();
    $("paymentServiceName").textContent = state.service.name || "Government Service";
    $("paymentFormMessage").textContent = "";
    const showPaymentModal = () => bootstrap.Modal.getOrCreateInstance($("retailerPaymentModal")).show();
    const serviceModal = bootstrap.Modal.getInstance($("serviceModal"));
    if (serviceModal) {
      $("serviceModal").addEventListener("hidden.bs.modal", showPaymentModal, { once: true });
      serviceModal.hide();
    } else showPaymentModal();
  }

  async function submitPayment(event) {
    event.preventDefault();
    if (state.profile?.role !== "retailer" || !state.shop || !state.user || !state.supabase) return;
    const button = $("paymentSubmitButton");
    button.disabled = true;
    button.textContent = "Submitting…";
    let paymentId = null;
    try {
      const customer_name = $("paymentCustomerName").value.trim();
      const customer_phone = $("paymentCustomerPhone").value.trim();
      const government_fee = Number($("paymentGovernmentFee").value || 0);
      const service_charge = Number($("paymentServiceCharge").value || 0);
      const payment_method = $("paymentMethod").value;
      const payment_reference = $("paymentReference").value.trim();
      const government_receipt_number = $("governmentReceiptNumber").value.trim();
      const applicant_reference_masked = $("maskedApplicantReference").value.trim();
      const file = $("officialReceiptFile").files?.[0] || null;
      if (!customer_name) throw new Error("Customer Name ଦିଅନ୍ତୁ।");
      if (!Number.isFinite(government_fee) || government_fee < 0 || !Number.isFinite(service_charge) || service_charge < 0) throw new Error("Fee ରାଶି ଠିକ୍ ଭାବରେ ଦିଅନ୍ତୁ।");
      if (!payment_method) throw new Error("Payment Method ବାଛନ୍ତୁ।");
      if (!payment_reference && !government_receipt_number && !file) throw new Error("Government Transaction Reference, Receipt Number କିମ୍ବା Official Receipt File ମଧ୍ୟରୁ ଅତିକମରେ ଗୋଟିଏ ଦିଅନ୍ତୁ।");
      if (file && (!/^(application\/pdf|image\/(jpeg|png|webp))$/.test(file.type) || file.size > 10485760)) throw new Error("Receipt PDF/JPG/PNG/WEBP ହେବା ଦରକାର ଏବଂ 10 MB ଠାରୁ କମ୍ ହେବା ଦରକାର।");
      paymentId = crypto.randomUUID();
      const payload = {
        id: paymentId,
        retailer_id: state.user.id,
        shop_id: state.shop.id,
        customer_name,
        customer_phone: customer_phone || null,
        service_code: String(state.service?.id || "other").slice(0,100),
        service_name: String(state.service?.name || "Government Service").slice(0,160),
        department_name: String(state.service?.department || state.service?.categoryTitle || "").slice(0,120) || null,
        official_portal_url: safeUrl(state.service?.officialUrl) || null,
        applicant_reference_masked: applicant_reference_masked || null,
        government_fee,
        service_charge,
        payment_method,
        payment_reference: payment_reference || null,
        government_receipt_number: government_receipt_number || null,
        status: "draft"
      };
      const { data: created, error: insertError } = await state.supabase.from("service_payments").insert(payload)
        .select("id,receipt_number").single();
      if (insertError) throw insertError;

      let receiptPath = null;
      if (file) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(-100);
        receiptPath = state.user.id + "/" + paymentId + "/" + safeName;
        const { error: uploadError } = await state.supabase.storage.from("payment-receipts")
          .upload(receiptPath, file, { upsert: false, contentType: file.type });
        if (uploadError) throw new Error("Draft ସେଭ୍ ହେଲା, କିନ୍ତୁ Receipt Upload ହେଲା ନାହିଁ: " + uploadError.message);
        const { error: pathError } = await state.supabase.from("service_payments")
          .update({ official_receipt_path: receiptPath }).eq("id", paymentId);
        if (pathError) throw pathError;
      }
      const { error: submitError } = await state.supabase.from("service_payments")
        .update({ status: "submitted", submitted_at: new Date().toISOString() }).eq("id", paymentId);
      if (submitError) throw submitError;
      bootstrap.Modal.getInstance($("retailerPaymentModal"))?.hide();
      showMessage("retailerPaymentMessage", "Payment Record " + (created?.receipt_number || "") + " ସଫଳତାର ସହିତ submit ହେଲା। Admin verification ପରେ status update ହେବ।");
      await loadRetailerHistory();
    } catch (error) {
      showMessage("paymentFormMessage", error.message, true);
    } finally {
      button.disabled = false;
      button.textContent = "Submit for Verification";
    }
  }

  async function loadRetailerHistory() {
    if (state.profile?.role !== "retailer" || !state.supabase) return;
    const body = $("retailerPaymentHistoryRows");
    body.innerHTML = '<tr><td colspan="7">Loading…</td></tr>';
    const { data, error } = await state.supabase.from("service_payments")
      .select("id,receipt_number,customer_name,service_name,total_amount,status,created_at,official_receipt_path")
      .order("created_at", {ascending:false}).limit(50);
    if (error) { body.innerHTML = '<tr><td colspan="7">Payment history load ହୋଇନାହିଁ।</td></tr>'; return; }
    if (!data?.length) { body.innerHTML = '<tr><td colspan="7">ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି payment record ନାହିଁ।</td></tr>'; return; }
    body.innerHTML = data.map(row => '<tr><td>'+esc(row.receipt_number)+'</td><td>'+esc(row.customer_name)+'</td><td>'+esc(row.service_name)+'</td><td>'+money(row.total_amount)+'</td><td><span class="payment-status status-'+esc(row.status)+'">'+esc(statusLabel(row.status))+'</span></td><td>'+new Date(row.created_at).toLocaleDateString("en-IN")+'</td><td><button type="button" class="payment-small-btn" data-print="'+esc(row.id)+'">Print Acknowledgement</button>'+(row.official_receipt_path?'<button type="button" class="payment-small-btn" data-official="'+esc(row.id)+'">Official Receipt</button>':'')+'</td></tr>').join("");
  }

  async function loadAdminPayments() {
    if (state.profile?.role !== "admin" || !state.supabase) return;
    const body = $("adminPaymentRows");
    if (!body) return;
    body.innerHTML = '<tr><td colspan="8">Loading payment records…</td></tr>';
    const { data, error } = await state.supabase.from("service_payments")
      .select("id,receipt_number,retailer_id,customer_name,service_name,total_amount,payment_reference,government_receipt_number,official_receipt_path,status,created_at")
      .order("created_at", {ascending:false}).limit(100);
    if (error) { body.innerHTML = '<tr><td colspan="8">Payment records load ହୋଇନାହିଁ। Migration / RLS ଯାଞ୍ଚ କରନ୍ତୁ।</td></tr>'; return; }
    const rows = data || [];
    $("adminPaymentTotal").textContent = rows.length;
    $("adminPaymentPending").textContent = rows.filter(r=>r.status==="submitted").length;
    $("adminPaymentVerified").textContent = rows.filter(r=>r.status==="verified").length;
    if (!rows.length) { body.innerHTML = '<tr><td colspan="8">କୌଣସି payment record ନାହିଁ।</td></tr>'; return; }
    body.innerHTML = rows.map(r => '<tr><td>'+esc(r.receipt_number)+'</td><td>'+esc(r.customer_name)+'</td><td>'+esc(r.service_name)+'</td><td>'+money(r.total_amount)+'</td><td>'+esc(r.payment_reference||r.government_receipt_number||"—")+'</td><td><span class="payment-status status-'+esc(r.status)+'">'+esc(statusLabel(r.status))+'</span></td><td>'+new Date(r.created_at).toLocaleDateString("en-IN")+'</td><td><div class="payment-admin-actions">'+(r.official_receipt_path?'<button type="button" data-admin-receipt="'+esc(r.id)+'">View Receipt</button>':'')+'<button type="button" data-review="verified" data-id="'+esc(r.id)+'">Verify</button><button type="button" data-review="failed" data-id="'+esc(r.id)+'">Failed</button><button type="button" data-review="refund_pending" data-id="'+esc(r.id)+'">Refund Track</button><button type="button" data-review="refunded" data-id="'+esc(r.id)+'">Refunded</button></div></td></tr>').join("");
  }

  async function handleAdminAction(event) {
    const receiptButton = event.target.closest("[data-admin-receipt]");
    if (receiptButton && state.profile?.role === "admin") {
      const { data: row, error: rowError } = await state.supabase.from("service_payments").select("official_receipt_path").eq("id", receiptButton.dataset.adminReceipt).single();
      if (rowError || !row?.official_receipt_path) { showMessage("adminPaymentMessage", "Official receipt ମିଳିଲା ନାହିଁ।", true); return; }
      const { data: signed, error: signError } = await state.supabase.storage.from("payment-receipts").createSignedUrl(row.official_receipt_path, 60);
      if (signError) { showMessage("adminPaymentMessage", signError.message, true); return; }
      window.open(signed.signedUrl, "_blank", "noopener");
      return;
    }
    const button = event.target.closest("[data-review]");
    if (!button || state.profile?.role !== "admin") return;
    const status = button.dataset.review;
    if (!window.confirm("ଏହି payment record ର status '" + statusLabel(status) + "' କରିବେ କି?")) return;
    const update = { status, admin_note: statusLabel(status), updated_at: new Date().toISOString() };
    if (status === "verified") { update.verified_at = new Date().toISOString(); update.verified_by = state.user.id; }
    const { error } = await state.supabase.from("service_payments").update(update).eq("id", button.dataset.id);
    if (error) { showMessage("adminPaymentMessage", error.message, true); return; }
    showMessage("adminPaymentMessage", "Payment status update ହେଲା।");
    await loadAdminPayments();
  }

  async function handleHistoryAction(event) {
    const printButton = event.target.closest("[data-print]");
    const officialButton = event.target.closest("[data-official]");
    if (printButton) {
      const { data, error } = await state.supabase.from("service_payments")
        .select("receipt_number,customer_name,customer_phone,service_name,department_name,government_fee,service_charge,total_amount,payment_method,payment_reference,government_receipt_number,status,created_at")
        .eq("id", printButton.dataset.print).single();
      if (error || !data) { showMessage("retailerPaymentMessage", "Receipt ଖୋଲିହେଲା ନାହିଁ।", true); return; }
      printAcknowledgement(data);
    }
    if (officialButton) {
      const { data, error } = await state.supabase.from("service_payments").select("official_receipt_path").eq("id", officialButton.dataset.official).single();
      if (error || !data?.official_receipt_path) return;
      const { data: signed, error: signError } = await state.supabase.storage.from("payment-receipts").createSignedUrl(data.official_receipt_path, 60);
      if (signError) { showMessage("retailerPaymentMessage", signError.message, true); return; }
      window.open(signed.signedUrl, "_blank", "noopener");
    }
  }

  function printAcknowledgement(row) {
    const w = window.open("", "_blank", "width=760,height=800");
    if (!w) { showMessage("retailerPaymentMessage", "Print window browser ଦ୍ୱାରା block ହୋଇଛି। Pop-up allow କରନ୍ତୁ।", true); return; }
    const html = '<!doctype html><html><head><meta charset="utf-8"><title>Online Seva Acknowledgement</title><style>body{font:14px Arial,sans-serif;color:#172033;padding:28px;max-width:760px;margin:auto}h1{margin:0;color:#173f75}small{color:#5d6878}.top{display:flex;justify-content:space-between;border-bottom:2px solid #173f75;padding-bottom:14px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:22px 0}.item{padding:10px;background:#f4f7fb;border-radius:8px}.item b{display:block;margin-bottom:5px}.total{font-size:20px;font-weight:bold}.notice{margin-top:24px;padding:12px;border:1px solid #d97706;background:#fff8e8;border-radius:8px}footer{margin-top:28px;color:#667085;font-size:11px}</style></head><body><div class="top"><div><h1>ONLINE SEVA</h1><small>Retailer Service Acknowledgement</small></div><div><b>'+esc(row.receipt_number)+'</b><br><small>'+esc(new Date(row.created_at).toLocaleString("en-IN"))+'</small></div></div><div class="grid"><div class="item"><b>Customer</b>'+esc(row.customer_name)+'<br>'+esc(row.customer_phone||"")+'</div><div class="item"><b>Service</b>'+esc(row.service_name)+'<br>'+esc(row.department_name||"")+'</div><div class="item"><b>Government Fee</b>'+money(row.government_fee)+'</div><div class="item"><b>Retailer Service Charge</b>'+money(row.service_charge)+'</div><div class="item"><b>Payment Method</b>'+esc(row.payment_method)+'</div><div class="item"><b>Government Reference</b>'+esc(row.government_receipt_number||row.payment_reference||"Not supplied")+'</div></div><p class="total">Total: '+money(row.total_amount)+'</p><p><b>Status:</b> '+esc(statusLabel(row.status))+'</p><div class="notice"><b>Important:</b> This is an Online Seva retailer acknowledgement only. It is not a Government receipt or proof of successful payment. The official department/provider receipt is separate. Payment status is subject to official verification.</div><footer>Keep the official receipt/reference safely. Do not share full Aadhaar/PAN numbers, OTPs, bank or card credentials.</footer><script>window.onload=()=>window.print();</script></body></html>';
    w.document.open(); w.document.write(html); w.document.close();
  }

  function showMessage(id, message, error = false) {
    const el = $(id); if (!el) return;
    el.textContent = message;
    el.classList.toggle("is-error", error);
    el.classList.toggle("is-success", !error);
  }
})();
