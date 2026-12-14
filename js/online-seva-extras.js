/* Online Seva-only dashboard banner, loading steps and music controls. */
(() => {
  "use strict";
  const cfg = window.SUPABASE_CONFIG || {};
  let client = null, musicAudio = null, musicConfig = null, loadingStarted = false, loadingCleanup = null, retailerMusicPreferenceKey = "os-retailer-music-off";

  function supabaseClient() {
    if (!client && window.supabase && cfg.url && cfg.anonKey && !String(cfg.url).includes("YOUR_") && !String(cfg.anonKey).includes("YOUR_")) {
      client = window.supabase.createClient(cfg.url, cfg.anonKey, { auth: { persistSession: true, autoRefreshToken: true } });
    }
    return client;
  }
  const $ = (id) => document.getElementById(id);

  function mountBanner() {
    const card = document.querySelector(".hero-card");
    if (!card || card.querySelector(".os-partner-scene")) return;
    const scene = document.createElement("div");
    scene.className = "os-partner-scene";
    scene.setAttribute("aria-label", "Two animated business partners meet and shake hands");
    scene.innerHTML = `
      <div class="os-scene-glow"></div>
      <div class="os-partner os-partner-left"><div class="os-head"><span class="os-hair"></span><span class="os-eye"></span><span class="os-smile"></span></div><div class="os-torso"><span class="os-tie"></span></div><span class="os-arm os-arm-near"></span><span class="os-arm os-arm-far"></span><span class="os-leg os-leg-one"></span><span class="os-leg os-leg-two"></span></div>
      <div class="os-partner os-partner-right"><div class="os-head"><span class="os-hair"></span><span class="os-eye"></span><span class="os-smile"></span></div><div class="os-torso"><span class="os-tie"></span></div><span class="os-arm os-arm-near"></span><span class="os-arm os-arm-far"></span><span class="os-leg os-leg-one"></span><span class="os-leg os-leg-two"></span></div>
      <div class="os-handshake">🤝</div>
      <div class="os-thanks">Thank You!<strong>Join Our Partner</strong></div>
    `;
    const emptyCol = card.querySelector(":scope > .col-md-4");
    if (emptyCol) emptyCol.replaceWith(scene); else card.prepend(scene);
  }

  function startHorizontalLoading() {
    const app = $("portalApp");
    if (!app || app.classList.contains("d-none") || loadingStarted) return;
    loadingStarted = true;
    const overlay = document.createElement("div");
    overlay.className = "os-loading-overlay";
    overlay.setAttribute("role", "status");
    overlay.setAttribute("aria-live", "polite");
    overlay.innerHTML = `
      <div class="os-loading-card"><div class="os-loading-brand">ONLINE <b>SEVA</b></div><h2>Preparing Your Workspace</h2>
        <div class="os-loading-steps">
          <div class="os-loading-step" data-step="0"><span class="os-step-dot">1</span><span>Building Progress</span><i></i></div>
          <div class="os-loading-step" data-step="1"><span class="os-step-dot">2</span><span>Loading Product Images</span><i></i></div>
          <div class="os-loading-step" data-step="2"><span class="os-step-dot">3</span><span>Configuring Dashboard</span><i></i></div>
        </div><p class="os-loading-status">Checking your account and preparing the dashboard…</p>
      </div>`;
    document.body.append(overlay);
    const steps = [...overlay.querySelectorAll(".os-loading-step")];
    const status = overlay.querySelector(".os-loading-status");
    let failed = false;
    const complete = (n) => { if (failed) return; steps[n].classList.add("is-complete"); steps[n].querySelector(".os-step-dot").textContent = "✓"; };
    const fail = (n, message) => {
      failed = true; steps[n].classList.add("is-error"); steps[n].querySelector(".os-step-dot").textContent = "!";
      status.textContent = message; status.classList.add("is-error");
      const retry = document.createElement("button"); retry.type = "button"; retry.textContent = "Close"; retry.className = "os-loading-close";
      retry.addEventListener("click", () => { cleanup(); overlay.remove(); }); overlay.querySelector(".os-loading-card").append(retry);
    };
    const started = Date.now();
    let observer = null;
    const cleanup = () => { if (observer) observer.disconnect(); app.removeEventListener("load", evaluate, true); app.removeEventListener("error", evaluate, true); loadingCleanup = null; };
    loadingCleanup = cleanup;
    const evaluate = () => {
      if (!document.body.contains(overlay) || failed) return;
      const nameReady = Boolean($("signedInName")?.textContent.trim());
      if (nameReady) complete(0);
      const container = $("serviceContainer");
      const cards = container ? [...container.querySelectorAll(".service-card")] : [];
      const rendered = Boolean(container && (cards.length > 0 || $("noResults")?.classList.contains("d-none") === false));
      const images = cards.flatMap(c => [...c.querySelectorAll("img")]);
      const imagesReady = rendered && images.every(img => img.complete && img.naturalWidth > 0);
      if (imagesReady) complete(1);
      const dashboardReady = imagesReady && Boolean($("brandName")?.textContent.trim()) && Boolean($("categoryNav")?.children.length || $("noResults")?.classList.contains("d-none") === false);
      if (dashboardReady) {
        complete(2); status.textContent = "Your Online Seva dashboard is ready.";
        cleanup(); setTimeout(() => overlay.remove(), 650);
        return;
      }
      if (Date.now() - started > 25000) {
        const n = !nameReady ? 0 : !imagesReady ? 1 : 2;
        fail(n, "Dashboard preparation did not finish. Please refresh and try again.");
      }
    };
    observer = new MutationObserver(evaluate);
    observer.observe(app, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "src"] });
    app.addEventListener("load", evaluate, true);
    app.addEventListener("error", evaluate, true);
    evaluate();
  }

  async function readMusicConfig() {
    const db = supabaseClient();
    if (!db) return null;
    const { data, error } = await db.from("site_music").select("audio_url,enabled,volume").eq("id", "main").maybeSingle();
    if (error) { console.warn("Online Seva music settings unavailable:", error.message); return null; }
    return data;
  }
  function mountMusicControl() {
    const card = document.querySelector(".hero-card");
    if (!card || $("osMusicToggle")) return;
    const button = document.createElement("button");
    button.id = "osMusicToggle"; button.className = "os-music-toggle"; button.type = "button";
    button.setAttribute("aria-label", "Turn background music on"); button.innerHTML = '<i class="bi bi-volume-mute-fill"></i><span>Music Off</span>';
    card.append(button);
    button.addEventListener("click", async () => {
      if (button.dataset.playing === "true") { stopMusic(true); return; }
      if (!musicConfig) musicConfig = await readMusicConfig();
      if (!musicConfig?.enabled || !musicConfig.audio_url) { button.title = "Music is currently unavailable"; return; }
      await playMusic(true);
    });
  }
  function setMusicButton(on) {
    const b = $("osMusicToggle"); if (!b) return;
    b.dataset.playing = String(on);
    b.innerHTML = on ? '<i class="bi bi-volume-up-fill"></i><span>Music On</span>' : '<i class="bi bi-volume-mute-fill"></i><span>Music Off</span>';
    b.setAttribute("aria-label", on ? "Turn background music off" : "Turn background music on");
  }
  async function playMusic(fromGesture = false) {
    if (!musicConfig?.enabled || !musicConfig.audio_url) return;
    if (localStorage.getItem(retailerMusicPreferenceKey) === "1" && !fromGesture) return;
    try {
      if (!musicAudio) musicAudio = new Audio();
      musicAudio.src = musicConfig.audio_url; musicAudio.loop = true;
      musicAudio.volume = Math.max(0, Math.min(1, Number(musicConfig.volume ?? 0.25)));
      await musicAudio.play(); setMusicButton(true);
      if (fromGesture) localStorage.removeItem(retailerMusicPreferenceKey);
    } catch (e) {
      setMusicButton(false);
      const b = $("osMusicToggle"); if (b) b.title = "Browser sound permission is needed. Tap to play.";
    }
  }
  function stopMusic(retailerChoice = false) {
    if (musicAudio) { musicAudio.pause(); musicAudio.currentTime = 0; }
    if (retailerChoice) localStorage.setItem(retailerMusicPreferenceKey, "1");
    setMusicButton(false);
  }
  let musicPoller = null;
  async function initMusic() {
    mountMusicControl();
    const db = supabaseClient();
    if (db) {
      const { data: { user } } = await db.auth.getUser();
      if (user?.id) retailerMusicPreferenceKey = "os-retailer-music-off:" + user.id;
    }
    musicConfig = await readMusicConfig();
    if (!musicConfig?.enabled || !musicConfig.audio_url) { setMusicButton(false); }
    else if (localStorage.getItem(retailerMusicPreferenceKey) !== "1") {
      await playMusic(false); // Browser autoplay policies may require the retailer's first tap.
    }
    if (!musicPoller) {
      musicPoller = setInterval(async () => {
        const latest = await readMusicConfig();
        const changed = latest?.audio_url !== musicConfig?.audio_url || Boolean(latest?.enabled) !== Boolean(musicConfig?.enabled);
        musicConfig = latest;
        if (!latest?.enabled || !latest.audio_url) stopMusic(false);
        else if (musicAudio && !musicAudio.paused) {
          if (changed) { musicAudio.src = latest.audio_url; musicAudio.loop = true; musicAudio.play().catch(() => setMusicButton(false)); }
          musicAudio.volume = Math.max(0, Math.min(1, Number(latest.volume ?? 0.25)));
        } else if (localStorage.getItem(retailerMusicPreferenceKey) !== "1") {
          await playMusic(false);
        }
      }, 20000);
    }
  }

  function mountMusicAdmin() {
    const panel = $("contentAdminPanel");
    if (!panel || $("osMusicAdmin")) return;
    const section = document.createElement("section");
    section.id = "osMusicAdmin"; section.className = "os-music-admin";
    section.innerHTML = `
      <div class="os-music-admin-head"><div><span class="admin-eyebrow">ONLINE SEVA ONLY</span><h3><i class="bi bi-music-note-beamed"></i> Music Management</h3><p>Retailer Bannerରେ background music control କରନ୍ତୁ। MP3 external HTTPS hostingରେ ରହିବ; ଏଠାରେ କେବଳ URL ଓ settings save ହେବ।</p></div><span class="os-music-admin-pill">ADMIN CONTROL</span></div>
      <div class="os-music-admin-grid">
        <label class="os-music-url">Direct HTTPS Audio URL<input id="osMusicUrl" type="url" placeholder="https://host.example/song.mp3"></label>
        <label>Admin Volume <output id="osMusicVolumeLabel">25%</output><input id="osMusicVolume" type="range" min="0" max="100" value="25"></label>
        <label class="os-music-switch"><input id="osMusicEnabled" type="checkbox"> Global Music ON (all retailers)</label>
      </div>
      <div class="os-music-admin-actions"><button type="button" id="osMusicTest">Test URL</button><button type="button" id="osMusicSave">Save Music Settings</button><button type="button" id="osMusicClear" class="danger">Permanent Delete</button></div>
      <p id="osMusicAdminMessage" role="status" aria-live="polite"></p>
      <audio id="osMusicPreview" preload="none"></audio>`;
    const saveButton = $("cmsSaveButton");
    if (saveButton) panel.insertBefore(section, saveButton); else panel.append(section);
    $("osMusicVolume").addEventListener("input", e => $("osMusicVolumeLabel").textContent = e.target.value + "%");
    $("osMusicTest").addEventListener("click", async () => {
      const url = $("osMusicUrl").value.trim(), msg = $("osMusicAdminMessage");
      if (!/^https:\/\//i.test(url)) { msg.textContent = "Direct HTTPS audio URL ଦିଅନ୍ତୁ।"; return; }
      const audio = $("osMusicPreview"); audio.pause(); audio.src = url; audio.volume = Number($("osMusicVolume").value) / 100;
      try { await audio.play(); msg.textContent = "Preview playing. Browser may require a tap to start audio."; }
      catch { msg.textContent = "URL load ହୋଇନାହିଁ କିମ୍ବା host audio access block କରିଛି। Direct MP3 URL ଯାଞ୍ଚ କରନ୍ତୁ।"; }
    });
    $("osMusicSave").addEventListener("click", saveMusicSettings);
    $("osMusicClear").addEventListener("click", clearMusicSettings);
    loadMusicAdmin();
  }
  async function requireAdmin() {
    const db = supabaseClient(); if (!db) throw new Error("Supabase configuration ମିଳିଲା ନାହିଁ।");
    const { data: { user }, error: authError } = await db.auth.getUser();
    if (authError || !user) throw new Error("Admin session ମିଳିଲା ନାହିଁ।");
    const { data: profile, error } = await db.from("profiles").select("role,is_active").eq("id", user.id).single();
    if (error || profile?.role !== "admin" || !profile?.is_active) throw new Error("କେବଳ active Admin ଏହି setting ବଦଳାଇପାରିବେ।");
    return db;
  }
  async function loadMusicAdmin() {
    if (!$("osMusicAdmin")) return;
    try {
      const db = await requireAdmin();
      const { data, error } = await db.from("site_music").select("audio_url,enabled,volume").eq("id", "main").maybeSingle();
      if (error) throw error;
      $("osMusicUrl").value = data?.audio_url || ""; $("osMusicEnabled").checked = Boolean(data?.enabled);
      $("osMusicVolume").value = Math.round(Number(data?.volume ?? 0.25) * 100);
      $("osMusicVolumeLabel").textContent = $("osMusicVolume").value + "%";
    } catch (e) { $("osMusicAdminMessage").textContent = e.message + " SQL migration run ହୋଇଛି କି ଯାଞ୍ଚ କରନ୍ତୁ।"; }
  }
  async function saveMusicSettings() {
    const msg = $("osMusicAdminMessage"), url = $("osMusicUrl").value.trim();
    try {
      if (url && !/^https:\/\//i.test(url)) throw new Error("Audio URL HTTPS ହେବା ଆବଶ୍ୟକ।");
      const db = await requireAdmin();
      const { error } = await db.from("site_music").upsert({ id: "main", audio_url: url || null, enabled: $("osMusicEnabled").checked && Boolean(url), volume: Number($("osMusicVolume").value) / 100, updated_at: new Date().toISOString() }, { onConflict: "id" });
      if (error) throw error;
      msg.textContent = "Music settings save ହେଲା। Retailer site refresh କଲେ ନୂଆ setting ପାଇବେ।";
      musicConfig = await readMusicConfig();
    } catch (e) { msg.textContent = "Save failed: " + e.message; }
  }
  async function clearMusicSettings() {
    if (!window.confirm("Online Seva databaseରୁ Music URL ଓ settings ସ୍ଥାୟୀ ଭାବେ delete କରିବେ କି? External hostingର MP3 file delete ହେବ ନାହିଁ।")) return;
    const msg = $("osMusicAdminMessage");
    try {
      const db = await requireAdmin();
      const { error } = await db.from("site_music").delete().eq("id", "main");
      if (error) throw error;
      $("osMusicUrl").value = ""; $("osMusicEnabled").checked = false; $("osMusicVolume").value = 25; $("osMusicVolumeLabel").textContent = "25%";
      msg.textContent = "Online Seva databaseରୁ Music record delete ହୋଇଛି। External MP3 file ଅଲଗା ଭାବେ delete କରିବାକୁ ପଡ଼ିବ।";
      musicConfig = null; stopMusic(false);
    } catch (e) { msg.textContent = "Delete failed: " + e.message; }
  }

  function watchPortal() {
    const app = $("portalApp"); if (!app) return;
    const observer = new MutationObserver(() => {
      if (!app.classList.contains("d-none")) {
        mountBanner(); startHorizontalLoading(); mountMusicControl();
        if (!app.dataset.osMusicLoaded) { app.dataset.osMusicLoaded = "1"; initMusic(); }
        if (!$("adminWorkspace")?.classList.contains("d-none")) mountMusicAdmin();
      } else {
        if (loadingCleanup) loadingCleanup();
        document.querySelector(".os-loading-overlay")?.remove();
        loadingStarted = false;
        if (app.dataset.osMusicLoaded) { delete app.dataset.osMusicLoaded; stopMusic(false); }
        if (musicPoller) { clearInterval(musicPoller); musicPoller = null; }
      }
    });
    observer.observe(app, { attributes: true, attributeFilter: ["class"], childList: true, subtree: true });
    if (!app.classList.contains("d-none")) { mountBanner(); startHorizontalLoading(); mountMusicControl(); initMusic(); }
  }
  document.addEventListener("DOMContentLoaded", watchPortal);
})();
