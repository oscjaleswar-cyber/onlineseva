(() => {
  "use strict";
  const SMARTPRINT_URL = "https://smartprint-643.pages.dev/login.html";
  const SMARTPRINT_ORIGIN = "https://smartprint-643.pages.dev";
  let overlay = null;
  let smartPrintWindow = null;
  let moduleButton = null;
  let childWatchTimer = null;

  function watchSmartPrintWindow() {
    if (childWatchTimer) window.clearInterval(childWatchTimer);
    childWatchTimer = window.setInterval(() => {
      if (!smartPrintWindow) {
        window.clearInterval(childWatchTimer);
        childWatchTimer = null;
        return;
      }
      if (smartPrintWindow.closed) {
        smartPrintWindow = null;
        window.clearInterval(childWatchTimer);
        childWatchTimer = null;
        const portal = document.getElementById("portalApp");
        if (portal && !portal.classList.contains("d-none")) showChooser();
      }
    }, 500);
  }

  function showChooser() {
    if (overlay) overlay.hidden = false;
    if (moduleButton) moduleButton.hidden = true;
    try { window.focus(); } catch {}
  }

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
          <div class="module-chooser-top">
            <div class="module-brand"><span class="module-brand-mark"><i class="bi bi-grid-1x2-fill"></i></span><div><strong>ONLINE SEVA</strong><small>Unified Digital Service Platform</small></div></div>
            <button type="button" class="module-final-exit" id="moduleFinalExit"><i class="bi bi-box-arrow-right"></i> Final Exit</button>
          </div>
          <span class="module-kicker">WELCOME TO YOUR WORKSPACE</span>
          <h1 id="moduleChooserTitle">Choose a Module</h1>
          <p class="module-intro">Open either workspace, or keep both running in separate windows at the same time.</p>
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
          <div class="module-parent-note"><i class="bi bi-shield-check"></i><span><strong>Online Seva Parent Window – Always Active</strong><small>SmartPrint opens in a separate window. You can return here and use both workspaces simultaneously.</small></span></div>
        </div>`;
      portal.prepend(overlay);

      overlay.querySelector("#openOnlineSeva").addEventListener("click", () => {
        overlay.hidden = true;
        if (moduleButton) moduleButton.hidden = false;
        try { sessionStorage.setItem("osd_active_module", "online-seva"); } catch {}
      });
      overlay.querySelector("#openSmartPrint").addEventListener("click", () => {
        if (smartPrintWindow && !smartPrintWindow.closed) {
          try { smartPrintWindow.focus(); } catch {}
          return;
        }
        const parentContext = encodeURIComponent(window.location.origin + window.location.pathname);
        const child = window.open(SMARTPRINT_URL + "?os_parent=" + parentContext, "_blank");
        if (!child) {
          const note = overlay.querySelector(".module-parent-note");
          note.classList.add("module-parent-warning");
          note.querySelector("small").textContent = "Popup blocked. Allow pop-ups for Online Seva, then select SmartPrint again.";
          return;
        }
        smartPrintWindow = child;
        watchSmartPrintWindow();
        try { child.focus(); } catch {}
      });
      overlay.querySelector("#moduleFinalExit").addEventListener("click", () => {
        const logout = document.getElementById("logoutButton");
        if (logout) logout.click();
      });
    }

    if (!moduleButton) {
      moduleButton = document.createElement("button");
      moduleButton.type = "button";
      moduleButton.id = "moduleSwitchButton";
      moduleButton.className = "module-switch-button";
      moduleButton.innerHTML = '<i class="bi bi-grid-1x2-fill"></i><span>Modules</span>';
      moduleButton.setAttribute("aria-label", "Open module chooser");
      moduleButton.addEventListener("click", showChooser);
      portal.append(moduleButton);
    }
    const isLoggedIn = !portal.classList.contains("d-none");
    if (isLoggedIn && !overlay.dataset.initialized) {
      overlay.hidden = false;
      overlay.dataset.initialized = "true";
    }
    if (!isLoggedIn) {
      overlay.hidden = true;
      moduleButton.hidden = true;
    } else {
      moduleButton.hidden = !overlay.hidden;
    }
  }

  function watchPortal() {
    const portal = document.getElementById("portalApp");
    if (!portal) return;
    buildChooser();
    const observer = new MutationObserver(() => {
      if (portal.classList.contains("d-none")) {
        if (overlay) overlay.hidden = true;
        if (moduleButton) moduleButton.hidden = true;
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
    if (event.origin !== SMARTPRINT_ORIGIN || event.source !== smartPrintWindow || event.data?.type !== "SMARTPRINT_LOGOUT") return;
    showChooser();
    if (moduleButton) moduleButton.hidden = true;
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watchPortal, { once: true });
  else watchPortal();
})();