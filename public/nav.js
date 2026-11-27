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

  // Leaflet measures its box when a map is created; after a page change the maps must measure again
  function resizeMaps() { for (const m of Object.values(G.maps || {})) { try { m.invalidateSize({ animate: false }); } catch { /* map not ready */ } } }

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
