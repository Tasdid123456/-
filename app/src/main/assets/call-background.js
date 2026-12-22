(() => {
  "use strict";

  // একই পেজে একাধিকবার লোড হওয়া আটকাবে
  if (window.__ROCKY_CALL_BG_INITIALIZED__) {
    if (typeof window.__ROCKY_FORCE_REFRESH__ === "function") {
      window.__ROCKY_FORCE_REFRESH__();
    }
    return;
  }
  window.__ROCKY_CALL_BG_INITIALIZED__ = true;

  const STYLE_ID = "rocky-auto-mobile-call-style";
  const ACTIVE_CLASS = "rocky-mobile-call-active";
  const GRID_ATTR = "data-rocky-grid";
  const TILE_ATTR = "data-rocky-tile";

  // প্রতিটি কলারের প্রোফাইল ছবির বদলে সবার কার্ডে একই call-bg.jpg চাইলে true করুন
  const FORCE_SINGLE_CUSTOM_BG = false;

  let savedViewportContent = null;
  let lastInCallState = null;

  function getCustomBg() {
    return typeof window.__ROCKY_CUSTOM_BG__ === "string" ? window.__ROCKY_CUSTOM_BG__ : "";
  }

  // লগইন ও চেকপয়েন্ট পেজ সম্পূর্ণ নিরাপদ রাখা
  function isAuthOrLoginPage() {
    const path = location.pathname.toLowerCase();
    if (
      path.includes("/login") ||
      path.includes("/checkpoint") ||
      path.includes("/recover") ||
      path.includes("/two_factor")
    ) {
      return true;
    }
    return !!document.querySelector(
      'form[action*="login"], input[name="email"][type="text"], input[name="pass"][type="password"]'
    );
  }

  function isCallActive() {
    if (isAuthOrLoginPage()) return false;

    const path = location.pathname.toLowerCase();
    if (path.includes("/groupcall") || path.includes("/call")) {
      return true;
    }

    const callButton = document.querySelector(
      [
        '[aria-label*="Leave call" i]',
        '[aria-label*="End call" i]',
        '[aria-label*="Mute microphone" i]',
        '[aria-label*="Unmute microphone" i]',
        '[aria-label*="Turn off microphone" i]',
        '[aria-label*="Turn on microphone" i]',
        '[aria-label*="কল শেষ"]',
        '[aria-label*="কল ত্যাগ"]',
        '[aria-label*="মাইক্রোফোন"]'
      ].join(", ")
    );
    return !!callButton;
  }

  // কল চলাকালীন স্ক্রিন যেন ঠিক ফোনের মতো ১:১ মাপে ফিট হয়
  function syncViewportAndWakeLock(inCall) {
    if (lastInCallState !== inCall) {
      lastInCallState = inCall;
      try {
        if (window.RockyBridge && typeof window.RockyBridge.setInCall === "function") {
          window.RockyBridge.setInCall(!!inCall);
        }
      } catch (_) {}
    }

    let meta = document.querySelector('meta[name="viewport"]');
    if (inCall) {
      if (!meta) {
        meta = document.createElement("meta");
        meta.name = "viewport";
        meta.setAttribute("data-rocky-created", "1");
        document.head.appendChild(meta);
      } else if (savedViewportContent === null) {
        savedViewportContent = meta.getAttribute("content") || "";
      }
      const target = "width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no";
      if (meta.getAttribute("content") !== target) {
        meta.setAttribute("content", target);
      }
    } else if (meta && savedViewportContent !== null) {
      meta.setAttribute("content", savedViewportContent);
      savedViewportContent = null;
    }
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      html.${ACTIVE_CLASS},
      html.${ACTIVE_CLASS} body {
        background-color: #000000 !important;
        overflow-x: hidden !important;
      }

      html.${ACTIVE_CLASS} [role="main"],
      html.${ACTIVE_CLASS} [role="dialog"] {
        background-color: #000000 !important;
      }

      /* ছবির মতো ২-কলাম মোবাইল কল গ্রিড */
      html.${ACTIVE_CLASS} [${GRID_ATTR}="1"] {
        display: grid !important;
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        gap: 8px !important;
        width: 100% !important;
        max-width: 100vw !important;
        margin: 0 auto !important;
        padding: 54px 8px 105px 8px !important;
        align-content: start !important;
        justify-content: center !important;
        box-sizing: border-box !important;
        overflow-y: auto !important;
        background: transparent !important;
      }

      /* প্রতিটি কলার কার্ড */
      html.${ACTIVE_CLASS} [${TILE_ATTR}="1"] {
        position: relative !important;
        width: 100% !important;
        min-width: 0 !important;
        aspect-ratio: 3 / 4 !important;
        min-height: 155px !important;
        max-height: 250px !important;
        border-radius: 16px !important;
        overflow: hidden !important;
        background-color: #141414 !important;
        background-image: var(--rocky-tile-bg, none) !important;
        background-size: cover !important;
        background-position: center center !important;
        background-repeat: no-repeat !important;
        box-sizing: border-box !important;
        margin: 0 !important;
      }

      html.${ACTIVE_CLASS} [${TILE_ATTR}="1"]::before {
        content: "" !important;
        position: absolute !important;
        inset: 0 !important;
        background: radial-gradient(circle at center, rgba(0,0,0,0.16) 0%, rgba(0,0,0,0.52) 100%) !important;
        pointer-events: none !important;
        z-index: 0 !important;
      }

      html.${ACTIVE_CLASS} [${TILE_ATTR}="1"] video {
        position: relative !important;
        z-index: 1 !important;
        width: 100% !important;
        height: 100% !important;
        object-fit: cover !important;
        border-radius: 16px !important;
      }

      /* মাঝের গোল প্রোফাইল ছবি ও সবুজ রিং */
      html.${ACTIVE_CLASS} [${TILE_ATTR}="1"] img {
        border-radius: 50% !important;
        border: 3px solid #00d26a !important;
        box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.45) !important;
        position: relative !important;
        z-index: 2 !important;
      }

      html.${ACTIVE_CLASS} [${TILE_ATTR}="1"] [role="button"],
      html.${ACTIVE_CLASS} [${TILE_ATTR}="1"] button {
        z-index: 3 !important;
      }
    `;
    document.head.appendChild(style);
  }

  function clearMarks() {
    document.querySelectorAll(`[${GRID_ATTR}]`).forEach((el) => el.removeAttribute(GRID_ATTR));
    document.querySelectorAll(`[${TILE_ATTR}]`).forEach((el) => {
      el.removeAttribute(TILE_ATTR);
      el.style.removeProperty("--rocky-tile-bg");
    });
  }

  function extractTileImageUrl(tile) {
    const customBg = getCustomBg();
    if (FORCE_SINGLE_CUSTOM_BG && customBg) {
      return customBg;
    }

    const imgs = tile.querySelectorAll("img[src]");
    for (const img of imgs) {
      const src = img.getAttribute("src") || "";
      if (
        src &&
        !src.startsWith("data:image/svg") &&
        (src.startsWith("http") || src.startsWith("data:") || src.startsWith("blob:"))
      ) {
        return src;
      }
    }

    const svgImg = tile.querySelector("svg image");
    if (svgImg) {
      const href = svgImg.getAttribute("href") || svgImg.getAttribute("xlink:href") || "";
      if (href) return href;
    }

    const bgNode = tile.querySelector('[style*="background-image"]');
    if (bgNode) {
      const match = bgNode.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/i);
      if (match && match[1]) return match[1];
    }

    return customBg || "";
  }

  function findParticipantGrid() {
    const knownGrid = document.querySelector(
      '[data-testid="call_participant_grid"], [aria-label*="Participants" i][role="grid"], [role="main"] [role="grid"]'
    );
    if (knownGrid && knownGrid.children.length > 0) {
      return knownGrid;
    }

    const root = document.querySelector('[role="dialog"], [role="main"]') || document.body;
    const candidates = root.querySelectorAll("div");

    let bestContainer = null;
    let bestScore = 0;

    for (const box of candidates) {
      const kids = Array.from(box.children).filter((ch) => {
        const rect = ch.getBoundingClientRect();
        return rect.width >= 70 && rect.height >= 70;
      });

      if (kids.length < 1 || kids.length > 30) continue;

      let participantLikeCount = 0;
      for (const kid of kids) {
        const hasMedia = !!kid.querySelector("img[src], svg image, video");
        const isControlBar = !!kid.querySelector(
          '[aria-label*="Leave call" i], [aria-label*="End call" i], [aria-label*="কল শেষ"]'
        );
        if (hasMedia && !isControlBar) {
          participantLikeCount++;
        }
      }

      if (participantLikeCount >= 1 && participantLikeCount === kids.length) {
        const score = participantLikeCount * 10 + (box.getBoundingClientRect().height > 180 ? 5 : 0);
        if (score > bestScore) {
          bestScore = score;
          bestContainer = box;
        }
      }
    }

    return bestContainer;
  }

  function applyCallEnhancements() {
    injectStyles();

    const active = isCallActive();
    syncViewportAndWakeLock(active);

    if (!active) {
      document.documentElement.classList.remove(ACTIVE_CLASS);
      clearMarks();
      return;
    }

    document.documentElement.classList.add(ACTIVE_CLASS);

    const grid = findParticipantGrid();
    if (!grid) return;

    if (grid.getAttribute(GRID_ATTR) !== "1") {
      clearMarks();
      grid.setAttribute(GRID_ATTR, "1");
    }

    const tiles = Array.from(grid.children).filter((el) => {
      const rect = el.getBoundingClientRect();
      return rect.width >= 60 && rect.height >= 60;
    });

    for (const tile of tiles) {
      tile.setAttribute(TILE_ATTR, "1");

      const liveVideo = tile.querySelector("video");
      const hasLiveVideo = liveVideo && liveVideo.videoWidth > 0 && !liveVideo.paused;

      if (!hasLiveVideo) {
        const imgUrl = extractTileImageUrl(tile);
        if (imgUrl) {
          const safeUrl = imgUrl.replace(/"/g, '\\"');
          tile.style.setProperty("--rocky-tile-bg", `url("${safeUrl}")`);
        }
      } else {
        tile.style.removeProperty("--rocky-tile-bg");
      }
    }
  }

  window.__ROCKY_FORCE_REFRESH__ = applyCallEnhancements;

  let debounceTimer = null;
  function scheduleUpdate() {
    if (debounceTimer) return;
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      applyCallEnhancements();
    }, 250);
  }

  applyCallEnhancements();

  if (document.body) {
    const observer = new MutationObserver(scheduleUpdate);
    observer.observe(document.body, { childList: true, subtree: true });
  }

  window.addEventListener("popstate", scheduleUpdate);
})();
