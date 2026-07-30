/* ============================================================
   sections.js: Use-case grid (filters + modal), pricing calculator
   Content lives in static HTML (<template id="tpl-...">); JS only
   filters, opens and computes. Safe if any element is missing.
   ============================================================ */
(function () {
  "use strict";

  /* ---------- AGENTS: industry filters ---------- */
  var filterWrap = document.getElementById("agentFilters");
  var grid = document.getElementById("agentsGrid");
  if (filterWrap && grid) {
    var cards = Array.prototype.slice.call(grid.querySelectorAll(".acard"));
    filterWrap.addEventListener("click", function (e) {
      var btn = e.target.closest(".afilter");
      if (!btn) return;
      filterWrap.querySelectorAll(".afilter").forEach(function (b) { b.classList.remove("is-active"); });
      btn.classList.add("is-active");
      var f = btn.getAttribute("data-filter");
      cards.forEach(function (card) {
        var show = f === "all" || card.getAttribute("data-industry") === f;
        card.classList.toggle("is-hidden", !show);
      });
    });
  }

  /* ---------- AGENTS: card click navigates to its full page ---------- */
  if (grid) {
    grid.addEventListener("click", function (e) {
      if (e.target.closest("a")) return; // let the explicit link work natively
      var card = e.target.closest(".acard[data-href]");
      if (card) window.location.href = card.getAttribute("data-href");
    });
  }

  /* ---------- PRICING: volume calculator ---------- */
  var slider = document.getElementById("pcalcSlider");
  if (slider) {
    var elRate = document.getElementById("pcalcRate");
    var elSave = document.getElementById("pcalcSave");
    var elMins = document.getElementById("pcalcMins");
    var elCost = document.getElementById("pcalcCost");
    var elThem = document.getElementById("pcalcThem");
    var elKeep = document.getElementById("pcalcKeep");
    var PLATFORM_RATE = 0.30; // typical VAPI/Retell style all-in $/min

    function effectiveRate(mins) {
      // 0.08 at 1k, easing down to 0.045 at 100k
      var lo = 1000, hi = 100000;
      var t = (Math.log(mins) - Math.log(lo)) / (Math.log(hi) - Math.log(lo));
      t = Math.max(0, Math.min(1, t));
      return 0.08 - t * (0.08 - 0.045);
    }
    function fmtMoney(n) {
      return "$" + Math.round(n).toLocaleString("en-US");
    }
    function update() {
      var mins = parseInt(slider.value, 10);
      var rate = effectiveRate(mins);
      var cost = mins * rate;
      var them = mins * PLATFORM_RATE;
      var keep = them - cost;
      var pct = Math.round((keep / them) * 100);
      if (elRate) elRate.textContent = "$" + rate.toFixed(3).replace(/0$/, "");
      if (elMins) elMins.textContent = mins.toLocaleString("en-US");
      if (elCost) elCost.textContent = fmtMoney(cost);
      if (elThem) elThem.textContent = fmtMoney(them);
      if (elKeep) elKeep.textContent = fmtMoney(keep);
      if (elSave) elSave.textContent = "You save ~" + pct + "% vs typical platform pricing, about " + fmtMoney(keep) + "/month";
      var fill = ((mins - 1000) / (100000 - 1000)) * 100;
      slider.style.setProperty("--fill", fill + "%");
    }
    slider.addEventListener("input", update);
    update();
  }
})();
