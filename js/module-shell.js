(() => {
  "use strict";
  const SMARTPRINT_URL = "https://smartprint-643.pages.dev/login.html";
  const SMARTPRINT_ORIGIN = "https://smartprint-643.pages.dev";
  let overlay = null;
  let smartPrintWindow = null;

  function buildChooser() {
    const portal = document.getElementById("portalApp");
    if (!portal) return;
    if (!overlay) {
      overlay = document.createElement("section");
      overlay.id = "moduleChooser";
      overlay.className = "module-chooser";
      overlay.setAttribute("aria-labelledby", "moduleChooserTitle");
      overlay.innerHTML = `
        <div class="module-chooser-inner">
          <div class="module-brand"><span class="module-brand-mark">OS</span><div><strong>ONLINE SEVA</strong><small>Unified Digital Service Platform</small></div></div>
          <span class="module-kicker">WELCOME TO YOUR WORKSPACE</span>
          <h1 id="moduleChooserTitle">Choose a Module</h1>
          <p class="module-intro">Select the workspace you want to use. Online Seva remains your parent window while SmartPrint works separately.</p>
          <div class="module-cards">
            <button type="button" class="module-card module-card-online" id="openOnlineSeva">
              <span class="module-icon"><i class="bi bi-grid-1x2-fill"></i></span>
              <span class="module-card-copy"><strong>Online Seva</strong><small>Digital services, applications and your existing Online Seva workspace.</small></span>
              <span class="module-arrow"><i class="bi bi-arrow-right"></i></span>
            </button>
            <button type="button" class="module-card module-card-print" id="openSmartPrint">
              <span class="module-icon"><i class="bi bi-printer-fill"></i></span>
              <span class="module-card-copy"><strong>SmartPrint</strong><small>Retailer login, print jobs, printer tools and SmartPrint workspace.</small></span>
              <span class="module-arrow"><i class="bi bi-box-arrow-up-right"></i></span>
            </button>
          </div>
          <div class="module-parent-note"><i class="bi bi-shield-check"></i><span><strong>Online Seva Parent Window – Always Active</strong><small>Keep this window open. Closing it will close the SmartPrint window opened from here.</small></span></div>
        </div>`;
      portal.prepend(overlay);
      overlay.querySelector("#openOnlineSeva").addEventListener("click", () => {
        overlay.hidden = true;
        try { sessionStorage.setItem("osd_active_module", "online-seva"); } catch {}
      });
      overlay.querySelector("#openSmartPrint").addEventListener("click", () => {
        if (smartPrintWindow && !smartPrintWindow.closed) {
          try { smartPrintWindow.focus(); } catch {}
          return;
        }
        const parentContext = encodeURIComponent(window.location.href);
        const child = window.open(SMARTPRINT_URL + "?os_parent=" + parentContext, "_blank");
        if (!child) {
          const note = overlay.querySelector(".module-parent-note");
          note.classList.add("module-parent-warning");
          note.querySelector("small").textContent = "Popup blocked. Allow pop-ups for Online Seva, then select SmartPrint again.";
          return;
        }
        smartPrintWindow = child;
        try { child.focus(); } catch {}
      });
    }
    if (!portal.classList.contains("d-none")) overlay.hidden = false;
  }

  function watchPortal() {
    const portal = document.getElementById("portalApp");
    if (!portal) return;
    buildChooser();
    const observer = new MutationObserver(() => {
      if (portal.classList.contains("d-none")) {
        if (overlay) overlay.hidden = true;
        if (smartPrintWindow && !smartPrintWindow.closed) {
          try { smartPrintWindow.close(); } catch {}
          smartPrintWindow = null;
        }
      } else {
        buildChooser();
      }
    });
    observer.observe(portal, { attributes: true, attributeFilter: ["class"] });
  }

  window.addEventListener("pagehide", () => {
    if (smartPrintWindow && !smartPrintWindow.closed) {
      try { smartPrintWindow.close(); } catch {}
    }
  }, { once: true });

  window.addEventListener("message", event => {
    if (event.origin !== SMARTPRINT_ORIGIN || event.data?.type !== "SMARTPRINT_LOGOUT") return;
    if (overlay) overlay.hidden = false;
    try { window.focus(); } catch {}
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watchPortal, { once: true });
  else watchPortal();
})();