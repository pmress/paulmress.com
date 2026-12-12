// Footer year
document.getElementById("year").textContent = new Date().getFullYear();

// ---------------------------------------------------------------
// Reduce-motion check shared by anything driven by rAF: true if the OS
// preference is set OR the accessibility widget's toggle is on. Checked
// live (not cached) so both sources can stop motion without a reload.
// ---------------------------------------------------------------
function pmMotionReduced() {
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.classList.contains("a11y-motion-reduce")
  );
}

// ---------------------------------------------------------------
// Nav toggle: hamburger opens a slide-in panel
// ---------------------------------------------------------------
(function initNavToggle() {
  const toggle = document.getElementById("nav-toggle");
  const panel = document.getElementById("nav-panel");
  const scrim = document.getElementById("nav-scrim");
  if (!toggle || !panel || !scrim) return;

  const panelCanvas = document.getElementById("nav-panel-canvas");
  const panelNet = panelCanvas
    ? createNodeNetwork(panelCanvas, panel, {
        linkDist: 110,
        density: 9000,
        minCount: 10,
        maxCount: 26,
        speed: 0.18,
      })
    : null;

  function openNav() {
    toggle.setAttribute("aria-expanded", "true");
    panel.classList.add("is-open");
    scrim.classList.add("is-open");
    panel.setAttribute("aria-hidden", "false");
    panel.removeAttribute("inert");
    document.body.style.overflow = "hidden";
    if (panelNet) panelNet.start();
  }

  function closeNav() {
    toggle.setAttribute("aria-expanded", "false");
    panel.classList.remove("is-open");
    scrim.classList.remove("is-open");
    panel.setAttribute("aria-hidden", "true");
    panel.setAttribute("inert", "");
    document.body.style.overflow = "";
    if (panelNet) panelNet.stop();
  }

  toggle.addEventListener("click", () => {
    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    if (isOpen) closeNav();
    else openNav();
  });

  scrim.addEventListener("click", closeNav);

  panel.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeNav);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeNav();
  });
})();

// ---------------------------------------------------------------
// Node network canvas: a quiet nod to "this person builds with AI"
// rather than just claiming it in copy. Shared by the hero background
// and the nav panel, so the same "techy" motif shows up in both places.
// ---------------------------------------------------------------
function createNodeNetwork(canvas, boundsEl, opts) {
  const ctx = canvas.getContext("2d");

  const LINK_DIST = opts.linkDist || 140;
  const NODE_COLOR = opts.color || "76, 58, 227";
  const LINE_COLOR = opts.color || "76, 58, 227";
  const SPEED = opts.speed || 0.25;
  const DENSITY = opts.density || 16000;
  const MIN_COUNT = opts.minCount || 18;
  const MAX_COUNT = opts.maxCount || 56;

  let nodes = [];
  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let rafId = null;
  let running = false;

  function sizeCanvas() {
    const rect = boundsEl.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function makeNodes() {
    const area = width * height;
    const count = Math.max(MIN_COUNT, Math.min(MAX_COUNT, Math.round(area / DENSITY)));
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * SPEED,
      vy: (Math.random() - 0.5) * SPEED,
    }));
  }

  function step() {
    ctx.clearRect(0, 0, width, height);

    nodes.forEach((n) => {
      n.x += n.vx;
      n.y += n.vy;
      if (n.x < 0 || n.x > width) n.vx *= -1;
      if (n.y < 0 || n.y > height) n.vy *= -1;
    });

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < LINK_DIST) {
          ctx.strokeStyle = `rgba(${LINE_COLOR}, ${0.16 * (1 - dist / LINK_DIST)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.stroke();
        }
      }
    }

    nodes.forEach((n) => {
      ctx.fillStyle = `rgba(${NODE_COLOR}, 0.45)`;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    });

    if (running && !pmMotionReduced()) rafId = requestAnimationFrame(step);
    else rafId = null;
  }

  function start() {
    running = true;
    sizeCanvas();
    makeNodes();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    step();
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
  }

  // Reacts to the a11y widget's toggle and to the OS-level preference,
  // so motion can be frozen or resumed live without restarting the canvas.
  function sync() {
    if (pmMotionReduced()) {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      if (running) step(); // one static frame; step() won't reschedule while reduced
    } else if (running && !rafId) {
      step();
    }
  }

  document.addEventListener("pm-a11y-change", sync);
  const motionMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (motionMQ.addEventListener) motionMQ.addEventListener("change", sync);
  else if (motionMQ.addListener) motionMQ.addListener(sync);

  return { start, stop };
}

(function initNetworkCanvases() {
  // Generalized so any section can opt into the same background motif by
  // giving its canvas the .hero-canvas class — not just the homepage hero.
  const canvases = document.querySelectorAll(".hero-canvas");
  if (!canvases.length) return;

  canvases.forEach((canvas) => {
    const bounds = canvas.parentElement;
    if (!bounds) return;

    const net = createNodeNetwork(canvas, bounds, {
      linkDist: 140,
      density: 16000,
      minCount: 18,
      maxCount: 56,
      speed: 0.25,
    });

    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(net.start, 150);
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) net.stop();
      else if (!pmMotionReduced()) net.start();
    });

    net.start();
  });
})();

// ---------------------------------------------------------------
// Scroll progress bar
// ---------------------------------------------------------------
const progressBar = document.getElementById("scroll-progress");

function updateProgress() {
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
  progressBar.style.width = pct + "%";
}

let ticking = false;
window.addEventListener("scroll", () => {
  if (!ticking) {
    requestAnimationFrame(() => {
      updateProgress();
      ticking = false;
    });
    ticking = true;
  }
});
updateProgress();

// ---------------------------------------------------------------
// Reveal-on-scroll
// ---------------------------------------------------------------
const revealEls = document.querySelectorAll("[data-reveal]");

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
  );
  revealEls.forEach((el) => observer.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add("is-visible"));
}

// Stagger timeline items slightly for a nicer cascade
document.querySelectorAll(".timeline-item").forEach((el, i) => {
  el.style.transitionDelay = Math.min(i * 60, 240) + "ms";
});

// ---------------------------------------------------------------
// Contact form -> Web3Forms
// ---------------------------------------------------------------
const WEB3FORMS_ACCESS_KEY = "de639a7b-3f57-4f6f-b113-dfadd5346e5d";

const form = document.getElementById("contact-form");
const status = document.getElementById("form-status");

// Only present on the homepage's Connect section; guard so pages without
// it (Story, About) don't throw and halt the rest of this script.
if (form) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!WEB3FORMS_ACCESS_KEY) {
      status.textContent = "Form isn't wired up to send email yet, so for now please reach out on LinkedIn.";
      status.className = "form-status is-error";
      return;
    }

    const submitBtn = form.querySelector("button[type='submit']");
    submitBtn.disabled = true;
    status.textContent = "Sending...";
    status.className = "form-status";

    const formData = new FormData(form);
    formData.append("access_key", WEB3FORMS_ACCESS_KEY);
    formData.append("subject", "New message from paulmress.com");

    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { Accept: "application/json" },
        body: formData,
      });
      const result = await response.json();

      if (result.success) {
        status.textContent = "Thanks! Your message is on its way.";
        status.className = "form-status is-success";
        form.reset();
      } else {
        throw new Error(result.message || "Submission failed");
      }
    } catch (err) {
      status.textContent = "Something went wrong sending that. Try LinkedIn instead?";
      status.className = "form-status is-error";
    } finally {
      submitBtn.disabled = false;
    }
  });
}

// ---------------------------------------------------------------
// Content toolbar: shared filter / sort / search organism.
// Used on /lab/ (facet: status) and /thinking/ (facet: topic) — same
// markup, same logic; only the data-status vocabulary differs per page.
// Guarded so pages without a .content-toolbar do nothing.
// ---------------------------------------------------------------
document.querySelectorAll(".content-toolbar").forEach((toolbar) => {
  const list = toolbar.nextElementSibling;
  if (!list) return;

  // Filter to items that opt in via data-status, so decorative siblings
  // (e.g. .thought-nodes-pulse) never get treated as filterable/sortable.
  const items = Array.from(list.children).filter((el) => el.hasAttribute("data-status"));
  const searchInput = toolbar.querySelector(".js-search");
  const searchField = toolbar.querySelector(".search-field");
  const clearSearchBtn = toolbar.querySelector(".search-field-clear");
  const sortSelect = toolbar.querySelector(".js-sort");
  const filterGroup = toolbar.querySelector(".js-filters");
  const countEl = toolbar.querySelector(".js-count");
  const clearAllBtn = toolbar.querySelector(".js-clear");
  if (!searchInput || !sortSelect || !filterGroup || !countEl) return;

  const noun = (countEl.textContent.split(" of ")[1] || "items").replace(/^\d+\s*/, "");
  let activeFilter = "all";

  // Progressive reveal (Experiment 5): every item already sits in the
  // page's static HTML -- nothing is fetched on scroll -- so a crawler
  // that never executes JavaScript (most AI crawlers, as of the research
  // behind this experiment) sees the full list regardless of how far a
  // person has scrolled. This only staggers what's *visually* shown,
  // batch by batch, as a real visitor nears the bottom of the list.
  const batchSize = parseInt(list.getAttribute("data-scroll-batch"), 10) || 2;
  let revealCount = batchSize;
  let sentinel = list.nextElementSibling;
  if (!sentinel || !sentinel.classList.contains("scroll-sentinel")) {
    sentinel = document.createElement("div");
    sentinel.className = "scroll-sentinel";
    sentinel.setAttribute("aria-hidden", "true");
    list.insertAdjacentElement("afterend", sentinel);
  }
  if ("IntersectionObserver" in window) {
    // No bottom rootMargin: on a short page a look-ahead margin fires the
    // reveal (and hides the sentinel as exhausted) before it's ever actually
    // scrolled into view, so "Scroll for more" never gets seen. Only trigger
    // once the sentinel is genuinely on screen. A short deliberate pause
    // before revealing the next batch (there's no real fetch to wait on)
    // gives "Scroll for more" a moment to actually be readable, instead of
    // being replaced within the same frame it appears.
    //
    // IntersectionObserver only fires on a threshold *crossing* (not on
    // every frame the target stays in view), and a plain scroll/resize
    // listener depends on one of those events actually firing again --
    // neither happens once the page is pinned at its exact max scroll
    // position with more items still to reveal: nothing further can
    // scroll, so no new scroll event ever fires, and a same-frame or
    // next-frame geometry re-check right after the DOM mutation isn't
    // reliably enough later than the browser's own layout settling
    // either. Confirmed live, twice, with both of those approaches: the
    // list stalled one batch short of the end and only a manual
    // scroll-away-and-back nudged it the rest of the way.
    // A short poll while the sentinel is visible and more remains to
    // reveal sidesteps all of that -- it doesn't wait for any specific
    // event, it just checks again a few times a second. Cheap (single
    // sentinel, self-cancelling the moment everything is shown or the
    // sentinel leaves view) and, unlike the event-driven approaches,
    // not dependent on the browser producing an event that this exact
    // situation may never produce.
    let isRevealing = false;
    let pollId = null;
    function sentinelInViewport() {
      const rect = sentinel.getBoundingClientRect();
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
      return rect.top < viewportHeight && rect.bottom > 0;
    }
    function stopPolling() {
      if (pollId !== null) {
        clearInterval(pollId);
        pollId = null;
      }
    }
    function tryReveal() {
      if (revealCount >= items.length) {
        stopPolling();
        return;
      }
      if (isRevealing) return;
      if (!sentinelInViewport()) return;
      isRevealing = true;
      setTimeout(() => {
        revealCount += batchSize;
        apply();
        isRevealing = false;
        if (revealCount >= items.length) stopPolling();
      }, 350);
    }
    function startPolling() {
      if (pollId !== null) return;
      pollId = setInterval(tryReveal, 400);
    }
    const revealObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          tryReveal();
          startPolling();
        }
      },
      { rootMargin: "0px" }
    );
    revealObserver.observe(sentinel);
    window.addEventListener("scroll", tryReveal, { passive: true });
    window.addEventListener("resize", tryReveal);
  } else {
    revealCount = items.length; // no IntersectionObserver: just show everything
  }

  function apply() {
    const q = searchInput.value.trim().toLowerCase();
    if (searchField) searchField.classList.toggle("has-value", q.length > 0);

    let visible = 0;
    items.forEach((el) => {
      const matchesFilter = activeFilter === "all" || el.getAttribute("data-status") === activeFilter;
      const matchesSearch = q === "" || (el.getAttribute("data-search") || "").indexOf(q) !== -1;
      const show = matchesFilter && matchesSearch;
      el.classList.toggle("is-toolbar-hidden", !show);
      if (show) visible++;
    });

    const sortMode = sortSelect.value;
    const statusOrder = { supported: 0, ongoing: 1, inconclusive: 2, rejected: 3 };
    const sorted = items.slice().sort((a, b) => {
      const oa = parseInt(a.getAttribute("data-order"), 10) || 0;
      const ob = parseInt(b.getAttribute("data-order"), 10) || 0;
      if (sortMode === "oldest") return oa - ob;
      if (sortMode === "status") {
        const sa = statusOrder[a.getAttribute("data-status")] ?? 9;
        const sb = statusOrder[b.getAttribute("data-status")] ?? 9;
        if (sa !== sb) return sa - sb;
        return ob - oa;
      }
      return ob - oa; // newest first (default)
    });
    sorted.forEach((el) => list.appendChild(el));

    // Layer progressive reveal on top of the filter result, in the same
    // sorted order, so "first N shown" always means the first N a person
    // would actually see -- filtered-out items are left alone here.
    let shownSoFar = 0;
    sorted.forEach((el) => {
      if (el.classList.contains("is-toolbar-hidden")) {
        el.classList.remove("is-scroll-hidden");
        return;
      }
      shownSoFar++;
      el.classList.toggle("is-scroll-hidden", shownSoFar > revealCount);
    });
    sentinel.classList.toggle("is-scroll-exhausted", visible <= revealCount);

    countEl.textContent = `${visible} of ${items.length} ${noun}`;
  }

  // Any filter/search/sort change starts the reveal over at one batch --
  // otherwise switching filters could leave a stale reveal count that no
  // longer matches what's actually been scrolled into view.
  function resetAndApply() {
    revealCount = batchSize;
    apply();
  }

  searchInput.addEventListener("input", resetAndApply);
  if (clearSearchBtn) {
    clearSearchBtn.addEventListener("click", () => {
      searchInput.value = "";
      resetAndApply();
    });
  }
  sortSelect.addEventListener("change", resetAndApply);
  filterGroup.querySelectorAll(".filter-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      filterGroup.querySelectorAll(".filter-chip").forEach((c) => {
        c.classList.remove("is-active");
        c.setAttribute("aria-pressed", "false");
      });
      chip.classList.add("is-active");
      chip.setAttribute("aria-pressed", "true");
      activeFilter = chip.getAttribute("data-filter");
      resetAndApply();
    });
  });
  if (clearAllBtn) {
    clearAllBtn.addEventListener("click", () => {
      searchInput.value = "";
      activeFilter = "all";
      filterGroup.querySelectorAll(".filter-chip").forEach((c) => {
        c.classList.remove("is-active");
        c.setAttribute("aria-pressed", "false");
      });
      const allChip = filterGroup.querySelector('[data-filter="all"]');
      if (allChip) {
        allChip.classList.add("is-active");
        allChip.setAttribute("aria-pressed", "true");
      }
      sortSelect.value = sortSelect.querySelector("option")?.value || "newest";
      resetAndApply();
    });
  }

  apply();
});

// ---------------------------------------------------------------
// Path tracker: opt-in, first-party, self-destructing 15-minute
// cookie feature (Lab Experiment 6). Tracks which pages were visited
// during one session -- nothing more. No renewal, no re-prompt: once
// the 15 minutes are up, it's gone. Dismissing the widget kills it
// immediately. Never transmitted anywhere -- see /privacy-policy/ for
// the full disclosure. The widget itself is injected here rather than
// living in per-page markup, so no page's HTML has to change to carry
// it, and no new page needs to remember to include it.
// ---------------------------------------------------------------
// Shared cookie helpers -- used by both the corner widget below and the
// full-page trail view on /cookie/, so the two stay in lockstep without
// duplicating the read/write/clear logic.
const PM_PATH_TRACKER_COOKIE = "pmPathTracker";
const PM_PATH_TRACKER_DURATION_MS = 15 * 60 * 1000; // fixed 15 minutes -- no renewal

function pmReadPathTrackerCookie() {
  const match = document.cookie.match(new RegExp("(?:^|; )" + PM_PATH_TRACKER_COOKIE + "=([^;]*)"));
  if (!match) return null;
  try {
    const data = JSON.parse(decodeURIComponent(match[1]));
    if (!data || !Array.isArray(data.trail) || typeof data.expires !== "number") return null;
    return data;
  } catch (e) {
    return null;
  }
}

function pmWritePathTrackerCookie(data) {
  const maxAge = Math.max(0, Math.round((data.expires - Date.now()) / 1000));
  document.cookie =
    PM_PATH_TRACKER_COOKIE + "=" + encodeURIComponent(JSON.stringify(data)) +
    "; path=/; max-age=" + maxAge + "; SameSite=Lax";
}

function pmClearPathTrackerCookie() {
  document.cookie = PM_PATH_TRACKER_COOKIE + "=; path=/; max-age=0";
}

(function initPathTracker() {
  const readCookie = pmReadPathTrackerCookie;
  const writeCookie = pmWritePathTrackerCookie;
  const clearCookie = pmClearPathTrackerCookie;
  const DURATION_MS = PM_PATH_TRACKER_DURATION_MS;

  const root = document.createElement("div");
  root.className = "path-tracker";
  root.innerHTML =
    '<div class="path-tracker-pre">' +
      '<button type="button" class="path-tracker-toggle">' +
        '<span class="path-tracker-dot" aria-hidden="true"></span>Opt in to track my path 🍪' +
      "</button>" +
      '<a href="/privacy-policy/" class="path-tracker-privacy">Privacy policy</a>' +
    "</div>" +
    '<div class="path-tracker-panel" role="status">' +
      '<span class="path-tracker-countdown-label">This cookie will self-destruct in</span>' +
      '<div class="path-tracker-panel-row">' +
        '<span class="path-tracker-dot path-tracker-dot--live" aria-hidden="true"></span>' +
        '<span class="path-tracker-countdown">15:00</span>' +
        '<span class="path-tracker-trail"></span>' +
        '<a href="/cookie/" class="path-tracker-view">View path</a>' +
        '<button type="button" class="path-tracker-stop">Stop tracking</button>' +
        '<button type="button" class="path-tracker-dismiss" aria-label="Stop tracking now">&times;</button>' +
      "</div>" +
    "</div>";
  document.body.appendChild(root);

  const toggleBtn = root.querySelector(".path-tracker-toggle");
  const panel = root.querySelector(".path-tracker-panel");
  const countdownEl = root.querySelector(".path-tracker-countdown");
  const trailEl = root.querySelector(".path-tracker-trail");
  const stopBtn = root.querySelector(".path-tracker-stop");
  const dismissBtn = root.querySelector(".path-tracker-dismiss");

  let timerId = null;

  function formatCountdown(ms) {
    const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return m + ":" + String(s).padStart(2, "0");
  }

  function render(data) {
    const remaining = data.expires - Date.now();
    if (remaining <= 0) {
      selfDestruct();
      return;
    }
    countdownEl.textContent = formatCountdown(remaining);
    trailEl.textContent = data.trail.length + (data.trail.length === 1 ? " page" : " pages");
    root.classList.add("is-active");
    panel.classList.toggle("is-critical", remaining < 60000);
  }

  function selfDestruct() {
    clearCookie();
    if (timerId) clearInterval(timerId);
    timerId = null;
    root.classList.remove("is-active");
    panel.classList.remove("is-critical");
  }

  function startTicking() {
    if (timerId) clearInterval(timerId);
    timerId = setInterval(() => {
      const data = readCookie();
      if (!data) {
        selfDestruct();
        return;
      }
      render(data);
    }, 1000);
  }

  function beginTracking(existing) {
    const path = window.location.pathname;
    let data = existing;
    if (!data) {
      data = { trail: [path], expires: Date.now() + DURATION_MS };
    } else if (data.trail[data.trail.length - 1] !== path) {
      data.trail.push(path);
    }
    writeCookie(data);
    render(data);
    startTicking();
  }

  toggleBtn.addEventListener("click", () => beginTracking(null));
  stopBtn.addEventListener("click", selfDestruct);
  dismissBtn.addEventListener("click", selfDestruct);

  // Resume an already-active session on load (logging this page into
  // the trail) rather than starting fresh -- opting in once should
  // follow a visitor around the site until it expires or is dismissed,
  // not reset every time they open a new page.
  const existing = readCookie();
  if (existing && existing.expires > Date.now()) {
    beginTracking(existing);
  }
})();

// ---------------------------------------------------------------
// Path map: the full-page live view of the path-tracker trail, at
// /cookie/. Reads the same cookie as the corner widget above and
// renders every visited page as a connected, growing trail of nodes.
// Guarded so pages without a .path-map container do nothing. Start/Stop
// delegate to the corner widget's own toggle/dismiss buttons instead of
// duplicating the opt-in/clear logic, so the two views can never drift
// out of sync with each other or with what the cookie actually holds.
// ---------------------------------------------------------------
(function initPathMap() {
  const mapEl = document.querySelector(".path-map");
  if (!mapEl) return;

  const PATH_LABELS = {
    "/": "Home",
    "/story/": "Story",
    "/thinking/": "Thinking",
    "/lab/": "Lab",
    "/lab/1/": "Lab · Experiment 1",
    "/lab/2/": "Lab · Experiment 2",
    "/lab/3/": "Lab · Experiment 3",
    "/lab/4/": "Lab · Experiment 4",
    "/lab/5/": "Lab · Experiment 5",
    "/lab/6/": "Lab · Experiment 6",
    "/about/": "About",
    "/design-system/": "Design System",
    "/privacy-policy/": "Privacy Policy",
    "/terms-and-conditions/": "Terms & Conditions",
    "/cookie/": "Cookie"
  };

  function labelFor(path) {
    if (PATH_LABELS[path]) return PATH_LABELS[path];
    const seg = path.replace(/\/+$/, "").split("/").pop();
    if (!seg) return "Home";
    return seg.replace(/-/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function formatCountdown(ms) {
    const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return m + ":" + String(s).padStart(2, "0");
  }

  function emptyStateHtml() {
    return (
      '<div class="path-map-empty">' +
        '<p class="path-map-empty-text">You haven&rsquo;t turned on path tracking yet &mdash; there&rsquo;s nothing to show. ' +
        'Opt in below (or via the widget in the corner) and this page fills in live, right up until it self-destructs.</p>' +
        '<button type="button" class="btn btn-primary path-map-start">Start tracking my path</button>' +
      "</div>"
    );
  }

  function activeStateHtml(data) {
    const remaining = data.expires - Date.now();
    const nodes = data.trail
      .map(function (path, i) {
        const isCurrent = i === data.trail.length - 1;
        return (
          '<li class="path-map-node' + (isCurrent ? " path-map-node--current" : "") + '">' +
            '<span class="path-map-node-dot" aria-hidden="true"></span>' +
            '<span class="path-map-node-body">' +
              '<span class="path-map-node-title">' + escapeHtml(labelFor(path)) + "</span>" +
              '<span class="path-map-node-path">' + escapeHtml(path) + "</span>" +
            "</span>" +
          "</li>"
        );
      })
      .join("");
    return (
      '<div class="path-map-status">' +
        '<span class="path-tracker-dot path-tracker-dot--live" aria-hidden="true"></span>' +
        '<span class="path-map-countdown">' + formatCountdown(remaining) + "</span>" +
        '<span class="path-map-count">' + data.trail.length + (data.trail.length === 1 ? " page" : " pages") + " visited</span>" +
        '<button type="button" class="path-map-stop">Stop tracking now</button>' +
      "</div>" +
      '<ol class="path-map-track">' + nodes + "</ol>"
    );
  }

  function wireStart() {
    const btn = mapEl.querySelector(".path-map-start");
    if (!btn) return;
    btn.addEventListener("click", function () {
      const toggle = document.querySelector(".path-tracker-toggle");
      if (toggle) toggle.click();
      render();
    });
  }

  function wireStop() {
    const btn = mapEl.querySelector(".path-map-stop");
    if (!btn) return;
    btn.addEventListener("click", function () {
      const dismiss = document.querySelector(".path-tracker-dismiss");
      if (dismiss) dismiss.click();
      render();
    });
  }

  function render() {
    const data = pmReadPathTrackerCookie();
    if (!data || data.expires <= Date.now()) {
      mapEl.innerHTML = emptyStateHtml();
      wireStart();
      return;
    }
    mapEl.innerHTML = activeStateHtml(data);
    wireStop();
  }

  render();
  setInterval(render, 1000);
})();

(function initContrastChecker() {
  const fgSwatch = document.getElementById("contrast-fg-swatch");
  if (!fgSwatch) return;

  const bgSwatch = document.getElementById("contrast-bg-swatch");
  const fgHex = document.getElementById("contrast-fg-hex");
  const bgHex = document.getElementById("contrast-bg-hex");
  const swapBtn = document.querySelector(".contrast-swap");
  const preview = document.querySelector(".contrast-preview");
  const ratioValue = document.querySelector(".contrast-ratio-value");
  const resultEls = {
    "aa-normal": document.querySelector('[data-contrast-result="aa-normal"]'),
    "aaa-normal": document.querySelector('[data-contrast-result="aaa-normal"]'),
    "aa-large": document.querySelector('[data-contrast-result="aa-large"]'),
    "aaa-large": document.querySelector('[data-contrast-result="aaa-large"]')
  };

  // Same relative-luminance/contrast-ratio math as scripts/accessibility_check.py's
  // contrast_ratio() -- kept in sync deliberately so this page and the internal
  // pre-deploy checker (Lab Experiment 8) always agree on a given pair of colors.
  function normalizeHex(raw) {
    let h = String(raw || "").trim().replace(/^#/, "");
    if (/^[0-9a-fA-F]{3}$/.test(h)) h = h.split("").map(function (c) { return c + c; }).join("");
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
    return "#" + h.toLowerCase();
  }

  function hexToRgb(hex) {
    const num = parseInt(hex.slice(1), 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }

  function relativeLuminance(rgb) {
    const chan = rgb.map(function (v) {
      v = v / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2];
  }

  function contrastRatio(hex1, hex2) {
    const l1 = relativeLuminance(hexToRgb(hex1));
    const l2 = relativeLuminance(hexToRgb(hex2));
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
  }

  function setResult(el, passes) {
    if (!el) return;
    el.textContent = passes ? "Pass" : "Fail";
    el.classList.toggle("pill--supported", passes);
    el.classList.toggle("pill--rejected", !passes);
  }

  function render() {
    const fg = normalizeHex(fgHex.value);
    const bg = normalizeHex(bgHex.value);
    fgHex.classList.toggle("is-invalid", !fg);
    bgHex.classList.toggle("is-invalid", !bg);
    if (!fg || !bg) return;

    fgSwatch.value = fg;
    bgSwatch.value = bg;
    if (preview) {
      preview.style.color = fg;
      preview.style.backgroundColor = bg;
    }

    const ratio = contrastRatio(fg, bg);
    if (ratioValue) ratioValue.textContent = ratio.toFixed(2) + " : 1";

    setResult(resultEls["aa-normal"], ratio >= 4.5);
    setResult(resultEls["aaa-normal"], ratio >= 7);
    setResult(resultEls["aa-large"], ratio >= 3);
    setResult(resultEls["aaa-large"], ratio >= 4.5);
  }

  fgSwatch.addEventListener("input", function () { fgHex.value = fgSwatch.value; render(); });
  bgSwatch.addEventListener("input", function () { bgHex.value = bgSwatch.value; render(); });
  fgHex.addEventListener("input", render);
  bgHex.addEventListener("input", render);

  if (swapBtn) {
    swapBtn.addEventListener("click", function () {
      const tmp = fgHex.value;
      fgHex.value = bgHex.value;
      bgHex.value = tmp;
      render();
    });
  }

  render();
})();

// ---------------------------------------------------------------
// Accessibility widget -- opt-in reading/display controls (text
// size, higher contrast, reduced motion, underlined links). Purely
// a rendering preference: stored in localStorage on this browser
// only, never transmitted anywhere, so unlike the path-tracker
// cookie above it needs no privacy disclosure. Injected here rather
// than living in per-page markup, so no page's HTML has to change to
// carry it and no new page needs to remember to include it -- same
// reasoning as the path-tracker widget.
// ---------------------------------------------------------------
const PM_A11Y_STORAGE_KEY = "pmA11yPrefs";
const PM_A11Y_DEFAULTS = { textSize: "base", contrast: false, reduceMotion: false, underlineLinks: false };

function pmReadA11yPrefs() {
  try {
    const raw = localStorage.getItem(PM_A11Y_STORAGE_KEY);
    if (!raw) return Object.assign({}, PM_A11Y_DEFAULTS);
    return Object.assign({}, PM_A11Y_DEFAULTS, JSON.parse(raw));
  } catch (e) {
    return Object.assign({}, PM_A11Y_DEFAULTS);
  }
}

function pmWriteA11yPrefs(prefs) {
  try {
    localStorage.setItem(PM_A11Y_STORAGE_KEY, JSON.stringify(prefs));
  } catch (e) {
    // Private mode / storage full / disabled -- the controls still
    // work for this page view, they just won't persist to the next.
  }
}

function pmApplyA11yPrefs(prefs) {
  const root = document.documentElement;
  root.classList.remove("a11y-text-lg", "a11y-text-xl");
  if (prefs.textSize === "lg") root.classList.add("a11y-text-lg");
  if (prefs.textSize === "xl") root.classList.add("a11y-text-xl");
  root.classList.toggle("a11y-contrast", !!prefs.contrast);
  root.classList.toggle("a11y-motion-reduce", !!prefs.reduceMotion);
  root.classList.toggle("a11y-underline-links", !!prefs.underlineLinks);
  document.dispatchEvent(new CustomEvent("pm-a11y-change", { detail: prefs }));
}

// Apply any saved prefs immediately, before the widget itself is
// built, so a returning visitor never sees an unstyled flash.
pmApplyA11yPrefs(pmReadA11yPrefs());

(function initA11yWidget() {
  let prefs = pmReadA11yPrefs();

  const root = document.createElement("div");
  root.className = "a11y-widget";
  root.innerHTML =
    '<button type="button" class="a11y-tab" aria-expanded="false" aria-controls="a11y-panel" aria-label="Accessibility settings">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="7.6" r="1.7" fill="currentColor" stroke="none"/><path d="M6.8 10.8 L17.2 10.8 M12 10.8 L12 15 M12 15 L9 19 M12 15 L15 19"/></svg>' +
    "</button>" +
    '<div id="a11y-panel" class="a11y-panel" role="region" aria-label="Reading and display settings" hidden>' +
      '<div class="a11y-panel-head">' +
        '<span class="a11y-panel-title">Read it your way</span>' +
        '<button type="button" class="a11y-close" aria-label="Close accessibility settings">&times;</button>' +
      "</div>" +
      '<div class="a11y-hr"></div>' +
      '<div class="a11y-section-label">Text size</div>' +
      '<div class="a11y-size-row">' +
        '<button type="button" class="a11y-size-btn a11y-size-btn--sm" data-size="base" aria-pressed="false">A</button>' +
        '<button type="button" class="a11y-size-btn a11y-size-btn--md" data-size="lg" aria-pressed="false">A</button>' +
        '<button type="button" class="a11y-size-btn a11y-size-btn--lg" data-size="xl" aria-pressed="false">A</button>' +
      "</div>" +
      '<div class="a11y-toggle-row">' +
        "<span>Higher contrast</span>" +
        '<button type="button" class="a11y-switch" data-pref="contrast" role="switch" aria-checked="false" aria-label="Higher contrast"><span class="a11y-track"><span class="a11y-knob"></span></span></button>' +
      "</div>" +
      '<div class="a11y-toggle-row">' +
        "<span>Reduce motion</span>" +
        '<button type="button" class="a11y-switch" data-pref="reduceMotion" role="switch" aria-checked="false" aria-label="Reduce motion"><span class="a11y-track"><span class="a11y-knob"></span></span></button>' +
      "</div>" +
      '<div class="a11y-toggle-row a11y-toggle-row--last">' +
        "<span>Underline links</span>" +
        '<button type="button" class="a11y-switch" data-pref="underlineLinks" role="switch" aria-checked="false" aria-label="Underline links"><span class="a11y-track"><span class="a11y-knob"></span></span></button>' +
      "</div>" +
      '<div class="a11y-hr a11y-hr--tight"></div>' +
      '<div class="a11y-footer-row">' +
        '<span class="a11y-footer-note">Applies instantly</span>' +
        '<button type="button" class="a11y-reset">Reset</button>' +
      "</div>" +
    "</div>";
  document.body.appendChild(root);

  const tab = root.querySelector(".a11y-tab");
  const panel = root.querySelector(".a11y-panel");
  const closeBtn = root.querySelector(".a11y-close");
  const sizeBtns = root.querySelectorAll(".a11y-size-btn");
  const switches = root.querySelectorAll(".a11y-switch");
  const resetBtn = root.querySelector(".a11y-reset");

  function render() {
    sizeBtns.forEach((btn) => {
      const isActive = btn.dataset.size === prefs.textSize;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
    switches.forEach((btn) => {
      const isOn = !!prefs[btn.dataset.pref];
      btn.classList.toggle("is-on", isOn);
      btn.setAttribute("aria-checked", String(isOn));
    });
    pmApplyA11yPrefs(prefs);
    pmWriteA11yPrefs(prefs);
  }

  function openPanel() {
    panel.hidden = false;
    tab.setAttribute("aria-expanded", "true");
  }

  function closePanel() {
    panel.hidden = true;
    tab.setAttribute("aria-expanded", "false");
    tab.focus();
  }

  tab.addEventListener("click", () => {
    if (panel.hidden) openPanel();
    else closePanel();
  });
  closeBtn.addEventListener("click", closePanel);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panel.hidden) closePanel();
  });

  sizeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      prefs.textSize = btn.dataset.size;
      render();
    });
  });

  switches.forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.pref;
      prefs[key] = !prefs[key];
      render();
    });
  });

  resetBtn.addEventListener("click", () => {
    prefs = Object.assign({}, PM_A11Y_DEFAULTS);
    render();
  });

  render();
})();
