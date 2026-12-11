# PaceShift — Universal HTML5 Video Speed & Frame Controller

> Take smooth keyboard, slider & floating-pill control over playback speed (0.25x to 4.0x) and frame stepping on any HTML5 video—including embedded iframes and Shadow DOM players.

**Manifest V3 (`v1.1.0`)** · Local-First · Zero Login · Zero Tracking

![PaceShift Preview](docs/preview.png)

## Overview
Keyboard, slider & floating-pill playback speed (0.25x-4x) and frame stepping for every HTML5 video. Built using `Toolbar Action Popup, Content Script Page Integration, Background Service Worker` with `chrome.storage.local` persistence and zero external dependencies.

## Features
- Universal HTML5 video speed control across all frames & Shadow DOM players (`0.25x` to `4.0x` presets + fine slider)
- Single-key shortcuts: `D` faster, `S` slower, `R` toggle `1×`, `Z` `-5s`, `X` `+10s`, `,`/`.` frame step (prevents YouTube double-step), `V` toggle HUD
- Resilient against SPA/YouTube ad speed resets via `play`/`loadedmetadata` listeners & `MutationObserver`
- Per-site speed memory synced cleanly across top-level & embedded `<iframe>` players + Reset Site / Reset All Sites controls
- Auto-hiding translucent Shadow DOM HUD pill (1.2s) + automatic open-tab injection on install/startup
- Strictly ignores typing inside inputs, textareas, contentEditables, and Shadow DOM inputs

## Reset & Data Controls
Dedicated recovery and reset actions are built into the UI so you can clear state cleanly at any point:

- `Reset Site to 1.0×`
- `Reset All Sites`

## Permissions & Privacy
**Permissions declared in `manifest.json`:** `storage, activeTab, scripting`

- **`storage`**: Persists user preferences, rules, and local data inside `chrome.storage` without external servers.
- **`activeTab`**: Grants temporary access to the currently active tab solely upon explicit toolbar or shortcut invocation.
- **`scripting`**: Injects local styles or reader/helper scripts into pages when requested.

- **Host access (`http://*/*, https://*/*`)**: Used solely for local DOM integration without sending page data off-device.

All data stays inside your browser profile. See [PRIVACY.md](PRIVACY.md).

## Install Locally (Developer Mode)
1. Clone or download this repository:
   ```bash
   git clone https://github.com/parthwagh9999/paceshift.git
   ```
2. Open Chrome and go to `chrome://extensions`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the cloned `paceshift` folder.

## Project Structure
```text
paceshift/
.gitignore
LICENSE.md
PRIVACY.md
README.md
background.js
manifest.json
content/
  paceshift.js
docs/
  preview.png
icons/
  icon128.png
  icon16.png
  icon48.png
popup/
  popup.css
  popup.html
  popup.js
```

## License
Source-Available for **Personal, Non-Commercial Use Only**. See [LICENSE.md](LICENSE.md).
