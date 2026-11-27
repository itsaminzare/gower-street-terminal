// Copyright (c) 2026 Mohammadamin Zare, University College London. All rights reserved. See LICENSE.
// App navigation: the sidebar switches between pages (#/overview, #/ships, ...). Every panel stays in the
// page and keeps updating; a page only decides which panels are shown and how they are laid out.
(() => {
  const G = window.GST, $ = (s) => document.querySelector(s);
  const VIEWS = {
    overview: "Overview", ships: "Live ships", alerts: "Incident alerts", desk: "AI trade desk",
    markets: "Markets", news: "News & statements", research: "Research",
  };
  const MAP_VIEWS = ["ships", "alerts"];
  // A short "what's on this page" note for each page; dismissed per page, and brought back with the ? button
  const TIPS = {
    overview: "Start here. The line at the top says what matters right now. Each card rates one chokepoint (hover for the reasons, click to see its ships), and Claude's brief explains what is going on.",
    ships: "Live ship positions. Amber markers are tankers. Use the tabs above each map to switch waterway, More ships for VesselFinder's wider coverage, and Replay to play back the last 24 hours.",
    alerts: "Everything the terminal has detected, newest first. Filter by severity or waterway; repeats are grouped. Hover an alert type to see what it means, and use Show on map to find the ship.",
    desk: "Claude proposes paper trades. Code prices each one and checks every risk limit, and nothing happens until you press Approve. Hover any number to see what it means.",
    markets: "Delayed prices for oil, gas, gold and tanker shares. Click a price for its full chart, or open one of the tools below.",
    news: "Credited news, official statements from every side, and social posts (always unverified). Click a headline to read the original.",
    research: "How the ideas behind the desk did on 20 past crises, tested honestly, and a day-by-day replay of the 2023–24 Red Sea crisis.",
  };
  const tipEl = document.createElement("div");
  tipEl.id = "page-tip"; tipEl.setAttribute("role", "note");
  tipEl.innerHTML = '<span class="pt-i" aria-hidden="true">i</span><span class="pt-text"></span><button class="pt-x">Got it</button>';
  $("#topbar").after(tipEl);
  const tipKey = (v) => "gst-tip-" + v;
  function showTip(view, force) {
    let seen = false; try { seen = localStorage.getItem(tipKey(view)) === "1"; } catch { /* private mode */ }
    tipEl.querySelector(".pt-text").textContent = TIPS[view] || "";
    tipEl.hidden = !TIPS[view] || (seen && !force);
  }
  tipEl.querySelector(".pt-x").addEventListener("click", () => {
    tipEl.hidden = true; try { localStorage.setItem(tipKey(document.body.dataset.view), "1"); } catch { /* private mode */ }
  });
  $("#tip-btn")?.addEventListener("click", () => showTip(document.body.dataset.view, true));

  // Leaflet measures its box when a map is created; after a page change the maps must measure again
  // ...and frames any map nobody has moved yet around its waterway and ships
  function resizeMaps() { for (const m of Object.values(G.maps || {})) { try { m.invalidateSize({ animate: false }); if (!m._userMoved) m._fit?.(); } catch { /* map not ready */ } } }

  function go(view, push = true) {
    if (!VIEWS[view]) view = "overview";
    const changed = document.body.dataset.view !== view;
    document.body.dataset.view = view;
    $("#view-title").textContent = VIEWS[view];
    document.title = `${VIEWS[view]} · Gower Street Terminal`;
    document.querySelectorAll(".sb-nav a").forEach((a) => a.classList.toggle("on", a.dataset.view === view));
    if (push && location.hash !== `#/${view}`) history.pushState(null, "", `#/${view}`);
    if (view === "desk") $('#an-tabs [data-t="desk"]')?.click();
    if (view === "overview" && (changed || !push)) $('#an-tabs [data-t="brief"]')?.click();
    document.body.classList.remove("sb-open");
    showTip(view);
    if (MAP_VIEWS.includes(view)) { resizeMaps(); requestAnimationFrame(resizeMaps); }
    if (changed) window.scrollTo(0, 0);
  }
  G.go = go;

  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[data-view]");
    if (link) { e.preventDefault(); go(link.dataset.view); return; }
    const tool = e.target.closest("[data-tool]");
    if (tool) { e.preventDefault(); $(`#tools [data-open="${tool.dataset.tool}"]`)?.click(); }
  });
  // "Locate" on an alert needs a map on screen: open the Alerts page (list + maps) first
  document.addEventListener("click", (e) => {
    if (e.target.closest(".alert .locate") && !MAP_VIEWS.includes(document.body.dataset.view)) go("alerts");
  }, true);
  addEventListener("popstate", () => go(location.hash.replace("#/", ""), false));

  // Phone: the sidebar slides in from the left
  $("#sb-toggle").addEventListener("click", () => document.body.classList.toggle("sb-open"));
  $("#sb-scrim").addEventListener("click", () => document.body.classList.remove("sb-open"));

  // Sidebar counts: alerts in the last 24 h, proposals waiting for a human
  function counts() {
    const s = G.state || {}, now = Date.now();
    const a = (s.alerts || []).filter((x) => now - new Date(x.time) < 864e5).length;
    const w = (s.desk?.ideas || []).filter((i) => i.status === "proposed").length;
    $("#sb-n-alerts").textContent = a ? String(a) : "";
    $("#sb-n-desk").textContent = w ? String(w) : "";
  }
  setInterval(counts, 5000); addEventListener("gst:desk", counts);

  go(location.hash.replace("#/", "") || "overview", false);
  setTimeout(counts, 1500);
})();
