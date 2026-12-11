const $ = (id) => document.getElementById(id);
let host = "";
let activeTab = null;

function toast(m) {
  const t = $("toast");
  if (!t) return;
  t.textContent = m;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 1600);
}

function isHttpTab(tab) {
  return Boolean(tab?.id && tab?.url && /^https?:/i.test(tab.url));
}

async function sendToTab(msg) {
  if (!isHttpTab(activeTab)) {
    toast("Not available on Chrome internal pages");
    return false;
  }
  try {
    await chrome.tabs.sendMessage(activeTab.id, msg);
    return true;
  } catch {
    try {
      await chrome.scripting.executeScript({
        target: { tabId: activeTab.id, allFrames: true },
        files: ["content/paceshift.js"]
      });
      await chrome.tabs.sendMessage(activeTab.id, msg);
      return true;
    } catch {
      toast("Unable to reach page video");
      return false;
    }
  }
}

async function render() {
  const { psSiteSpeeds = {}, psHudHidden = false } = await chrome.storage.local.get(["psSiteSpeeds", "psHudHidden"]);
  const cur = host && psSiteSpeeds[host] ? Number(psSiteSpeeds[host]) : 1.0;
  $("ratePill").textContent = `${cur.toFixed(2)}×`;
  $("rateSlider").value = String(cur);
  $("toggleHudBtn").textContent = psHudHidden ? "Show HUD" : "Hide HUD";
  document.querySelectorAll("[data-r]").forEach((b) => {
    b.classList.toggle("btn-primary", Math.abs(Number(b.dataset.r) - cur) < 0.01);
  });
}

let rateQueue = Promise.resolve();
function setRate(rate) {
  const r = Math.min(4.0, Math.max(0.25, Math.round(rate * 100) / 100));
  rateQueue = rateQueue.then(async () => {
    if (host) {
      const { psSiteSpeeds = {} } = await chrome.storage.local.get("psSiteSpeeds");
      if (Math.abs(r - 1.0) < 0.005) delete psSiteSpeeds[host];
      else psSiteSpeeds[host] = r;
      await chrome.storage.local.set({ psSiteSpeeds });
    }
    await sendToTab({ type: "SET_RATE", rate: r });
    toast(`Speed set to ${r.toFixed(2)}×`);
    render();
  });
  return rateQueue;
}

(async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  activeTab = tab || null;
  if (isHttpTab(tab)) {
    try {
      host = new URL(tab.url).hostname.replace(/^www\./, "");
      $("siteLbl").textContent = host;
    } catch {}
  } else {
    $("siteLbl").textContent = "Internal Chrome page";
  }
  render();
})();

document.querySelectorAll("[data-r]").forEach((b) => {
  b.addEventListener("click", () => setRate(Number(b.dataset.r)));
});

$("rateSlider").addEventListener("input", () => {
  const val = Number($("rateSlider").value);
  $("ratePill").textContent = `${val.toFixed(2)}×`;
});

$("rateSlider").addEventListener("change", () => {
  setRate(Number($("rateSlider").value));
});

$("resetSiteBtn").addEventListener("click", () => setRate(1.0));

$("resetAllBtn").addEventListener("click", async () => {
  await chrome.storage.local.set({ psSiteSpeeds: {} });
  if (isHttpTab(activeTab)) {
    await sendToTab({ type: "SET_RATE", rate: 1.0 });
  }
  toast("All saved site speeds cleared");
  render();
});

$("toggleHudBtn").addEventListener("click", async () => {
  const ok = await sendToTab({ type: "TOGGLE_HUD" });
  if (!ok) {
    const { psHudHidden = false } = await chrome.storage.local.get("psHudHidden");
    await chrome.storage.local.set({ psHudHidden: !psHudHidden });
  }
  render();
});
