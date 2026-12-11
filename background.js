// PaceShift — Open-Tab Backfill & Top-Frame Host Resolver
async function backfillTabs() {
  try {
    const tabs = await chrome.tabs.query({ url: ["http://*/*", "https://*/*"] });
    for (const tab of tabs) {
      if (!tab.id) continue;
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id, allFrames: true },
          files: ["content/paceshift.js"]
        });
      } catch {}
    }
  } catch {}
}

chrome.runtime.onInstalled.addListener(() => {
  backfillTabs();
});

chrome.runtime.onStartup.addListener(() => {
  backfillTabs();
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "GET_TOP_HOST") {
    let host = "";
    try {
      if (sender.tab?.url) host = new URL(sender.tab.url).hostname.replace(/^www\./, "");
    } catch {}
    sendResponse({ host });
    return false;
  }
});
