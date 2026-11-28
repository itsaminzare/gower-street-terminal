// Copyright (c) 2026 Mohammadamin Zare, University College London. All rights reserved. See LICENSE.
// Plain-English help: a styled explanation bubble for anything with a title or data-tip (hover, keyboard focus,
// or tap on a phone), plus the shared wording for alert types and trading terms.
(() => {
  const G = (window.GST = window.GST || {});

  // What each alert means, in plain words (keyed by the server's alert kind)
  G.KIND_INFO = {
    "ais-dark": ["Went dark", "The ship stopped sending its position while under way inside a watched area. It can be a coverage gap, a fault, or a crew switching the transponder off on purpose."],
    "ais-restored": ["Signal back", "A ship that had gone silent is sending its position again."],
    "sanctioned-vessel": ["Sanctioned ship", "This ship matches the US Treasury (OFAC) sanctions list."],
    "gps-jump": ["GPS jump", "The ship's reported position leapt further than it could possibly sail: often GPS jamming or a faked position."],
    "gps-interference": ["GPS jamming", "Several ships' positions jumped at once in the same area, which usually means deliberate GPS jamming."],
    "nav-emergency": ["Emergency status", "The ship reports it cannot steer or is not under command."],
    "sudden-stop": ["Sudden stop", "The ship stopped abruptly at sea, away from any anchorage."],
    "course-reversal": ["Turned back", "The ship turned sharply back on itself while moving at speed."],
    "sts-transfer": ["Ship-to-ship transfer", "Two ships are side by side at sea away from port, which can mean cargo being moved between them."],
    "flow-drop": ["Traffic drop", "Ships passing through this chokepoint fell well below their usual 90-day level (IMF PortWatch)."],
    "price-move": ["Price move", "A price moved sharply: 1% or more is a warning, 4% or more is critical."],
    "spread-move": ["Spread move", "The gap between near and later oil futures jumped, a sign the market's view of supply changed."],
    "news-incident": ["Reported incident", "A named news outlet reported an incident in a watched area."],
    "official-statement": ["Official statement", "A government or armed group made a statement about a watched area."],
  };

  // Trading and shipping terms used across the app
  G.TERMS = {
    "P(win)": "The AI's estimated chance that the trade makes money after costs.",
    "R": "Results are counted in R: 1R is the amount risked (the distance from entry to stop). +2R means twice the risk was made.",
    "R:R": "Reward to risk: how far the target is compared with the stop. 2.0 means the target is twice as far away as the stop.",
    "EV": "Expected value after costs, worked out by code: probability of winning times the gain, minus probability of losing times the loss.",
    "Brier": "Forecast accuracy: how well the AI's win probabilities matched what happened. 0 is perfect, 0.25 is no better than a coin flip.",
    "Spread": "The price gap between two futures months. When oil for now costs more than oil later (backwardation), the market fears a shortage.",
    "AIS": "AIS is the radio system ships use to broadcast their position, speed and type. This terminal uses free shore receivers, which see little inside the straits.",
  };

  // ---- the bubble
  const tip = document.createElement("div");
  tip.className = "tipbox"; tip.setAttribute("role", "tooltip"); tip.hidden = true;
  document.addEventListener("DOMContentLoaded", () => document.body.append(tip));
  let cur = null, timer = 0;
  const target = (el) => el?.closest?.("[data-tip], [title]");
  function adopt(el) { if (el.hasAttribute("title")) { const t = el.getAttribute("title"); if (t) el.dataset.tip = t; el.removeAttribute("title"); } }
  function show(el) {
    adopt(el); const text = el.dataset.tip; if (!text) return;
    cur = el; tip.textContent = text; tip.hidden = false;
    const r = el.getBoundingClientRect(), w = Math.min(320, innerWidth - 16);
    tip.style.maxWidth = w + "px";
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = Math.min(Math.max(8, r.left + r.width / 2 - tw / 2), innerWidth - tw - 8);
    let y = r.bottom + 8; if (y + th > innerHeight - 8) y = r.top - th - 8;
    tip.style.left = x + "px"; tip.style.top = Math.max(8, y) + "px";
  }
  function hide() { cur = null; tip.hidden = true; }
  document.addEventListener("mouseover", (e) => {
    const el = target(e.target); if (!el || el === cur) return;
    if (el.closest(".leaflet-container") && !el.closest(".leaflet-control, .map-legend")) return; // map markers keep Leaflet's own tooltips
    adopt(el); clearTimeout(timer); timer = setTimeout(() => show(el), 280);
  });
  document.addEventListener("mouseout", (e) => { const el = target(e.target); if (el && !el.contains(e.relatedTarget)) { clearTimeout(timer); hide(); } });
  document.addEventListener("focusin", (e) => { const el = target(e.target); if (el) show(el); });
  document.addEventListener("focusout", hide);
  addEventListener("scroll", hide, true);
  // Phones: tap an ⓘ to read its explanation
  document.addEventListener("click", (e) => {
    const i = e.target.closest(".info-i"); if (!i) { if (!e.target.closest(".tipbox")) hide(); return; }
    e.preventDefault(); e.stopPropagation(); cur === i ? hide() : show(i);
  }, true);

  // An ⓘ marker with an explanation, for use in rendered HTML
  G.info = (text) => `<span class="info-i" tabindex="0" data-tip="${String(text).replace(/&/g, "&amp;").replace(/"/g, "&quot;")}" aria-label="What is this?">i</span>`;
})();
