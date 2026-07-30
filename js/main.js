/* RapidXAI — interactions: pill nav + mega menu, orb canvas, reveals, counters, cursor, magnetic buttons */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- nav scroll state (+ hide-on-scroll-down on mobile) ---------- */
  var nav = document.getElementById("nav");
  var lastY = window.scrollY;
  var onScroll = function () {
    var y = window.scrollY;
    nav.classList.toggle("is-scrolled", y > 40);
    if (window.innerWidth <= 900) {
      var menuOpen = document.getElementById("mnav").classList.contains("is-open");
      if (!menuOpen && y > 160 && y > lastY + 6) {
        nav.classList.add("is-hidden");
      } else if (y < lastY - 6 || y <= 160 || menuOpen) {
        nav.classList.remove("is-hidden");
      }
    } else {
      nav.classList.remove("is-hidden");
    }
    lastY = y;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- mega menu (Verticals) ---------- */
  var vertItem = document.getElementById("vertItem");
  var vertTrigger = document.getElementById("vertTrigger");
  var mega = document.getElementById("megaMenu");
  var megaOpen = false;
  var closeTimer = null;

  function setMega(open) {
    megaOpen = open;
    mega.classList.toggle("is-open", open);
    vertItem.classList.toggle("is-open", open);
    vertTrigger.setAttribute("aria-expanded", String(open));
    mega.setAttribute("aria-hidden", String(!open));
  }
  vertTrigger.addEventListener("click", function (e) {
    e.stopPropagation();
    setMega(!megaOpen);
  });
  if (fine) {
    vertItem.addEventListener("mouseenter", function () { clearTimeout(closeTimer); setMega(true); });
    vertItem.addEventListener("mouseleave", function () { closeTimer = setTimeout(function () { setMega(false); }, 180); });
    mega.addEventListener("mouseenter", function () { clearTimeout(closeTimer); });
    mega.addEventListener("mouseleave", function () { closeTimer = setTimeout(function () { setMega(false); }, 180); });
  }
  document.addEventListener("click", function (e) {
    if (megaOpen && !mega.contains(e.target) && e.target !== vertTrigger) setMega(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && megaOpen) setMega(false);
  });
  mega.addEventListener("click", function (e) {
    if (e.target.closest("a")) setMega(false);
  });

  /* ---------- mobile overlay ---------- */
  var burger = document.getElementById("navBurger");
  var mnav = document.getElementById("mnav");
  burger.addEventListener("click", function () {
    var open = mnav.classList.toggle("is-open");
    burger.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
    mnav.setAttribute("aria-hidden", String(!open));
    document.body.style.overflow = open ? "hidden" : "";
  });
  mnav.addEventListener("click", function (e) {
    if (e.target.closest("a")) {
      mnav.classList.remove("is-open");
      burger.classList.remove("is-open");
      burger.setAttribute("aria-expanded", "false");
      mnav.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }
  });

  /* ---------- scroll reveals (IO + rect fallback so nothing can stay hidden) ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  function markIn(el) {
    if (!el.classList.contains("is-in")) {
      el.classList.add("is-in");
      revealObserver.unobserve(el);
    }
  }
  var revealObserver = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) markIn(en.target);
      });
    },
    { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
  );
  revealEls.forEach(function (el) { revealObserver.observe(el); });

  var sweepPending = false;
  function revealSweep() {
    sweepPending = false;
    var vh = window.innerHeight;
    revealEls = revealEls.filter(function (el) {
      if (el.classList.contains("is-in")) return false;
      var r = el.getBoundingClientRect();
      if (r.top < vh - 20 && r.bottom > 0) { markIn(el); return false; }
      return true;
    });
  }
  function queueSweep() {
    if (!sweepPending) { sweepPending = true; requestAnimationFrame(revealSweep); }
  }
  window.addEventListener("scroll", queueSweep, { passive: true });
  window.addEventListener("resize", queueSweep);
  window.addEventListener("load", queueSweep);
  queueSweep();

  /* ---------- animated counters ---------- */
  function animateCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var suffix = el.getAttribute("data-suffix") || "";
    var dur = 1600;
    var start = null;
    function fmt(v) {
      return v >= 1000 ? Math.round(v).toLocaleString("en-US") : Math.round(v);
    }
    function frame(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(frame);
    }
    if (reduceMotion) {
      el.textContent = fmt(target) + suffix;
      return;
    }
    requestAnimationFrame(frame);
  }
  var countObserver = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          animateCount(en.target);
          countObserver.unobserve(en.target);
        }
      });
    },
    { threshold: 0.6 }
  );
  document.querySelectorAll("[data-count]").forEach(function (el) {
    countObserver.observe(el);
  });

  /* ---------- custom cursor ---------- */
  var dot = document.querySelector(".cursor-dot");
  var ring = document.querySelector(".cursor-ring");
  if (fine && !reduceMotion) {
    var mx = -100, my = -100, rx = -100, ry = -100;
    document.addEventListener("mousemove", function (e) {
      mx = e.clientX;
      my = e.clientY;
      document.body.classList.add("has-cursor");
      dot.style.transform = "translate(" + (mx - 3) + "px," + (my - 3) + "px)";
    }, { passive: true });
    (function ringLoop() {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      ring.style.transform = "translate(" + (rx - 17) + "px," + (ry - 17) + "px)";
      requestAnimationFrame(ringLoop);
    })();
    document.querySelectorAll("a, button, summary").forEach(function (el) {
      el.addEventListener("mouseenter", function () { ring.classList.add("is-hot"); });
      el.addEventListener("mouseleave", function () { ring.classList.remove("is-hot"); });
    });
  }

  /* ---------- magnetic buttons ---------- */
  if (fine && !reduceMotion) {
    document.querySelectorAll(".magnetic").forEach(function (el) {
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        var x = e.clientX - r.left - r.width / 2;
        var y = e.clientY - r.top - r.height / 2;
        el.style.transform = "translate(" + x * 0.18 + "px," + y * 0.22 + "px)";
      });
      el.addEventListener("mouseleave", function () {
        el.style.transform = "";
      });
    });
  }

  /* ---------- hero orb: rotating dot-sphere point cloud (ink + cyan on white) ---------- */
  var canvas = document.getElementById("orb");
  if (canvas && !reduceMotion) {
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W, H, R;
    var points = [];
    var N = 750;
    var mouseX = 0, mouseY = 0, targX = 0, targY = 0;

    function sizeCanvas() {
      var rect = canvas.getBoundingClientRect();
      W = rect.width;
      H = rect.height;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = Math.min(W, H) * 0.36;
    }
    sizeCanvas();
    window.addEventListener("resize", sizeCanvas);

    var golden = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < N; i++) {
      var y = 1 - (i / (N - 1)) * 2;
      var rad = Math.sqrt(1 - y * y);
      var theta = golden * i;
      points.push({ x: Math.cos(theta) * rad, y: y, z: Math.sin(theta) * rad });
    }

    document.addEventListener("mousemove", function (e) {
      targX = (e.clientX / window.innerWidth - 0.5) * 0.6;
      targY = (e.clientY / window.innerHeight - 0.5) * 0.6;
    }, { passive: true });

    var t = 0;
    function draw() {
      t += 0.0028;
      mouseX += (targX - mouseX) * 0.04;
      mouseY += (targY - mouseY) * 0.04;
      ctx.clearRect(0, 0, W, H);
      var cx = W / 2, cy = H / 2;
      var rotY = t + mouseX;
      var rotX = 0.35 + mouseY;
      var sy = Math.sin(rotY), cyo = Math.cos(rotY);
      var sx = Math.sin(rotX), cxo = Math.cos(rotX);

      for (var i = 0; i < N; i++) {
        var p = points[i];
        var x1 = p.x * cyo - p.z * sy;
        var z1 = p.x * sy + p.z * cyo;
        var y1 = p.y * cxo - z1 * sx;
        var z2 = p.y * sx + z1 * cxo;

        var depth = (z2 + 1) / 2;
        var px = cx + x1 * R;
        var py = cy + y1 * R;
        var size = 0.6 + depth * 1.9;

        // front hemisphere: cyan; back: pale ink — tuned for a white canvas
        if (depth > 0.62) {
          ctx.fillStyle = "rgba(0, 173, 196," + (0.25 + depth * 0.6) + ")";
        } else {
          ctx.fillStyle = "rgba(10, 12, 16," + (0.04 + depth * 0.16) + ")";
        }
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
      }

      var grad = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.25);
      grad.addColorStop(0, "rgba(2, 237, 255, 0.06)");
      grad.addColorStop(1, "rgba(2, 237, 255, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      requestAnimationFrame(draw);
    }
    draw();
  }
})();

/* ---------- video testimonial facades (click-to-play, lazy iframes) ---------- */
(function () {
  "use strict";
  var vids = document.querySelectorAll(".vid[data-video]");
  vids.forEach(function (fig) {
    var id = fig.getAttribute("data-video");
    var frame = fig.querySelector(".vid__frame");
    var variant = fig.getAttribute("data-thumb") || "hqdefault";
    var img = new Image();
    img.onload = function () {
      frame.style.backgroundImage = "url('https://i.ytimg.com/vi/" + id + "/" + variant + ".jpg')";
    };
    img.onerror = function () {
      frame.style.backgroundImage = "url('https://i.ytimg.com/vi/" + id + "/hqdefault.jpg')";
    };
    img.src = "https://i.ytimg.com/vi/" + id + "/" + variant + ".jpg";

    frame.addEventListener("click", function () {
      if (frame.querySelector("iframe")) return;
      var iframe = document.createElement("iframe");
      iframe.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0&playsinline=1";
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.allowFullscreen = true;
      iframe.title = "Client testimonial video";
      frame.appendChild(iframe);
      var play = frame.querySelector(".vid__play");
      if (play) play.remove();
    });
  });
})();

/* ---------- hero founder film ----------
   GO LIVE: set HERO_VIDEO.id to the YouTube video id (e.g. "dQw4w9WgXcQ").
   The placeholder swaps to a click-to-play facade automatically.       */
(function () {
  "use strict";
  var HERO_VIDEO = { type: "youtube", id: "" };

  var frame = document.getElementById("heroVideoFrame");
  if (!frame || !HERO_VIDEO.id) return;

  frame.classList.add("is-live");
  frame.style.backgroundImage = "url('https://i.ytimg.com/vi/" + HERO_VIDEO.id + "/maxresdefault.jpg')";
  var fallback = new Image();
  fallback.onerror = function () {
    frame.style.backgroundImage = "url('https://i.ytimg.com/vi/" + HERO_VIDEO.id + "/hqdefault.jpg')";
  };
  fallback.src = "https://i.ytimg.com/vi/" + HERO_VIDEO.id + "/maxresdefault.jpg";

  var ph = frame.querySelector(".hvideo__placeholder");
  if (ph) ph.remove();
  var play = document.createElement("button");
  play.className = "vid__play";
  play.setAttribute("aria-label", "Play: why RapidXAI");
  play.innerHTML = "<span>\u25B6</span>";
  frame.appendChild(play);

  frame.addEventListener("click", function () {
    if (frame.querySelector("iframe")) return;
    var iframe = document.createElement("iframe");
    iframe.src = "https://www.youtube-nocookie.com/embed/" + HERO_VIDEO.id + "?autoplay=1&rel=0&playsinline=1";
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    iframe.title = "Why RapidXAI";
    frame.appendChild(iframe);
    play.remove();
  });
})();

/* ---------- rotating announcement bar + footer join ---------- */
(function () {
  "use strict";
  var bar = document.getElementById("announce");
  if (bar) {
    var tag = document.getElementById("announceTag");
    var msg = document.getElementById("announceMsg");
    var items = [
      { t: "GUARANTEE", m: "100% of clients see a minimum 5× ROI — modeled in writing before we build." },
      { t: "WORLDWIDE", m: "Deployments live across India, the UK, the US and the Gulf." },
      { t: "FOUNDING SLOTS", m: "Three deployment slots open for this month. Book the ROI consult." },
      { t: "14 DAYS", m: "From audit to deployed in your live pipeline — not a sandbox." }
    ];
    var i = 0;
    setInterval(function () {
      bar.classList.add("is-fading");
      setTimeout(function () {
        i = (i + 1) % items.length;
        tag.textContent = items[i].t;
        msg.textContent = items[i].m;
        bar.classList.remove("is-fading");
      }, 420);
    }, 5000);
  }

  var form = document.getElementById("joinForm");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = document.getElementById("joinEmail").value.trim();
      if (!email) return;
      window.location.href = "mailto:shreyas@rapid-xai.com?subject=" +
        encodeURIComponent("Add me to the RapidXAI list") +
        "&body=" + encodeURIComponent("My email: " + email);
    });
  }
})();
