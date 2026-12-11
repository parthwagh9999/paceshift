// PaceShift — Universal HTML5 Video Speed & Frame Stepper
(() => {
  if (window.__paceShiftInjected) return;
  window.__paceShiftInjected = true;

  let host = location.hostname.replace(/^www\./, "");
  let currentRate = 1.0;
  let lastPrefRate = 1.5;
  let hudHost = null;
  let hudTimer = null;
  let hudHidden = false;
  const boundVideos = new WeakSet();
  const observedRoots = new WeakSet();

  function loadHostRate() {
    chrome.storage.local.get(["psSiteSpeeds", "psHudHidden"], ({ psSiteSpeeds = {}, psHudHidden = false }) => {
      hudHidden = Boolean(psHudHidden);
      if (host && psSiteSpeeds[host]) {
        currentRate = Number(psSiteSpeeds[host]) || 1.0;
        applyRate(currentRate, false, false);
      }
    });
  }

  chrome.runtime.sendMessage({ type: "GET_TOP_HOST" }, (res) => {
    if (!chrome.runtime.lastError && res?.host) {
      host = res.host;
    }
    loadHostRate();
  });

  function collectVideos(root, out = []) {
    if (!root) return out;
    const stack = [root];
    while (stack.length) {
      const node = stack.pop();
      if (!node) continue;
      if (node.querySelectorAll) {
        node.querySelectorAll("video").forEach((v) => out.push(v));
        const all = node.querySelectorAll("*");
        for (let i = 0; i < all.length; i++) {
          if (all[i].shadowRoot) {
            observeRoot(all[i].shadowRoot);
            stack.push(all[i].shadowRoot);
          }
        }
      }
    }
    return out;
  }

  function bindVideo(v) {
    if (!v || boundVideos.has(v)) return;
    boundVideos.add(v);
    const enforce = () => {
      v.preservesPitch = true;
      if (Math.abs(v.playbackRate - currentRate) > 0.005) {
        v.playbackRate = currentRate;
      }
    };
    v.addEventListener("play", enforce);
    v.addEventListener("playing", enforce);
    v.addEventListener("loadedmetadata", enforce);
    enforce();
  }

  function observeRoot(root) {
    if (!root || observedRoots.has(root)) return;
    observedRoots.add(root);
    const mo = new MutationObserver((muts) => {
      for (const m of muts) {
        for (const n of m.addedNodes) {
          if (n.nodeType !== 1) continue;
          if (n.tagName === "VIDEO") bindVideo(n);
          collectVideos(n).forEach(bindVideo);
          if (n.shadowRoot) observeRoot(n.shadowRoot);
        }
      }
    });
    mo.observe(root, { childList: true, subtree: true });
  }

  observeRoot(document.documentElement);
  collectVideos(document).forEach(bindVideo);

  function activeVideo() {
    const vids = collectVideos(document).filter((v) => v.readyState >= 1 || v.videoWidth > 140 || v.src || v.currentSrc);
    return vids.find((v) => !v.paused) || vids[0] || null;
  }

  function flashHud(text, forceShow = false) {
    if (hudHidden && !forceShow) return;
    clearTimeout(hudTimer);
    if (!hudHost) {
      hudHost = document.createElement("div");
      hudHost.id = "paceshift-hud-host";
      hudHost.attachShadow({ mode: "open" });
      document.documentElement.appendChild(hudHost);
    }
    const sh = hudHost.shadowRoot;
    sh.textContent = "";
    const style = document.createElement("style");
    style.textContent = `.hud{position:fixed;top:16px;left:16px;z-index:2147483647;background:rgba(15,23,42,0.82);` +
      `color:#F8FAFC;font:700 13px -apple-system,BlinkMacSystemFont,sans-serif;padding:6px 12px;border-radius:9999px;` +
      `pointer-events:none;font-variant-numeric:tabular-nums;backdrop-filter:blur(8px);box-shadow:0 8px 20px rgba(0,0,0,0.3);}`;
    const pill = document.createElement("div");
    pill.className = "hud";
    pill.textContent = text;
    sh.append(style, pill);

    hudTimer = setTimeout(() => {
      hudHost?.remove();
      hudHost = null;
    }, 1200);
  }

  function applyRate(rate, save = true, showHud = true) {
    currentRate = Math.min(4.0, Math.max(0.25, Math.round(rate * 100) / 100));
    if (currentRate !== 1.0) lastPrefRate = currentRate;
    const vids = collectVideos(document);
    vids.forEach((v) => {
      bindVideo(v);
      v.preservesPitch = true;
      v.playbackRate = currentRate;
    });
    if (showHud) flashHud(`${currentRate.toFixed(2)}×`);
    if (save && host) {
      chrome.storage.local.get("psSiteSpeeds", ({ psSiteSpeeds = {} }) => {
        if (Math.abs(currentRate - 1.0) < 0.005) delete psSiteSpeeds[host];
        else psSiteSpeeds[host] = currentRate;
        chrome.storage.local.set({ psSiteSpeeds });
      });
    }
  }

  function isEditableTarget(e) {
    const path = typeof e.composedPath === "function" ? e.composedPath() : [e.target];
    for (const el of path) {
      if (!el || !el.tagName) continue;
      const tag = el.tagName.toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
      if (el.isContentEditable) return true;
    }
    return false;
  }

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (isEditableTarget(e)) return;

    const k = e.key.toLowerCase();
    if (k === "v") {
      hudHidden = !hudHidden;
      chrome.storage.local.set({ psHudHidden: hudHidden });
      if (hudHidden) {
        clearTimeout(hudTimer);
        hudHost?.remove();
        hudHost = null;
      } else {
        flashHud("HUD On", true);
      }
      return;
    }

    const v = activeVideo();
    if (!v) return;

    if (k === "d") applyRate(v.playbackRate + 0.1);
    else if (k === "s") applyRate(v.playbackRate - 0.1);
    else if (k === "r") applyRate(Math.abs(v.playbackRate - 1.0) < 0.05 ? lastPrefRate : 1.0);
    else if (k === "z") { v.currentTime = Math.max(0, v.currentTime - 5); flashHud("−5s"); }
    else if (k === "x") { v.currentTime += 10; flashHud("+10s"); }
    else if (k === "," && v.paused) {
      e.preventDefault();
      e.stopPropagation();
      v.currentTime = Math.max(0, v.currentTime - 1 / 30);
      flashHud("−1 frame");
    } else if (k === "." && v.paused) {
      e.preventDefault();
      e.stopPropagation();
      v.currentTime += 1 / 30;
      flashHud("+1 frame");
    }
  }, true);

  chrome.runtime.onMessage.addListener((msg, _s, sendResponse) => {
    if (msg.type === "SET_RATE") {
      applyRate(msg.rate, true, true);
      sendResponse({ ok: true, rate: currentRate });
    } else if (msg.type === "TOGGLE_HUD") {
      hudHidden = !hudHidden;
      chrome.storage.local.set({ psHudHidden: hudHidden });
      if (hudHidden) {
        clearTimeout(hudTimer);
        hudHost?.remove();
        hudHost = null;
      } else {
        flashHud("HUD On", true);
      }
      sendResponse({ ok: true, hudHidden });
    }
  });
})();
