/* ===========================================================================
 * RapidXAI — premium.js  (INTEGRATED MOTION LAYER)
 * ---------------------------------------------------------------------------
 * Purely additive. Loads via <script defer> AFTER main.js, after the DOM is
 * parsed. Welds four independently-authored modules into one file:
 *
 *   0) BODY.PREMIUM GATE  — single, early, idempotent add (fine && !reduceMotion)
 *   1) SCROLL    — Lenis smooth scroll + ScrollTrigger sync + anchors +
 *                  scroll-progress bar + marquee velocity skew + hero parallax
 *   2) WEBGL     — raw WebGL1 aurora background on #gl (no three.js)
 *   3) CURSOR    — premium custom cursor (.pc-dot / .pc-ring)
 *   4) TEXT      — char split + GSAP hero intro + cursor-repel physics
 *
 * Globals (loaded via CDN <script defer> before this file; ALWAYS guarded):
 *   window.gsap, window.ScrollTrigger, window.Lenis
 *
 * VISIBILITY CONTRACT (verified against styles.css):
 *   - .reveal defaults to opacity:0 and is shown by main.js's IntersectionObserver
 *     (+ rect-sweep fallback) on EVERY path, independent of this file.
 *   - `body.premium .hero .reveal { opacity:1 }` and `.hero__title .char { opacity:1 }`
 *     FORCE the hero visible whenever `premium` is set, so adding the class can
 *     never trap the hero hidden. The reduced-motion media query also forces all
 *     .reveal visible. The GSAP intro only ever ANIMATES from 0 -> 1 and force-shows
 *     on completion / timeout / error. The hero therefore shows in every combination
 *     of {gsap present|absent} x {reduceMotion} x {mobile|desktop}.
 *
 * Each module is its own try/catch-guarded IIFE: one failure never blocks the rest.
 * No ES-module syntax, no TypeScript, no bare references to undefined globals.
 * =========================================================================== */
(function () {
  'use strict';

  /* =========================================================================
   * 0) BODY.PREMIUM — added once, early, and idempotently.
   *
   *    The cursor module and the text module both historically wanted to add
   *    this class. We dedupe here so the gate is unambiguous: add it only when
   *    (fine && !reduceMotion). Per the verified CSS this only ever FORCES the
   *    hero visible (lines 717-718 of styles.css) and hides main.js's old
   *    cursor (line 684) — it can never leave the hero invisible. The sub-
   *    modules below no longer add it themselves.
   * ======================================================================= */
  try {
    var _fine = false, _rm = false;
    try { _fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
    try { _rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (_fine && !_rm && document.body) {
      document.body.classList.add('premium'); // idempotent
    }
  } catch (e) {}

})();


/* ===========================================================================
 * 1) SCROLL SYSTEM
 * Lenis smooth scroll + scroll progress + anchors + marquee velocity skew +
 * hero parallax. Self-contained, purely additive. Runs first so `lenis` is
 * available for any later module that wants it (none currently rebind it).
 * =========================================================================== */
(function () {
  'use strict';

  /* ---- GUARDS ------------------------------------------------------------ */
  var reduceMotion = false, fine = false, isMobile = false;
  try { reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  try { fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
  isMobile = window.innerWidth <= 900;

  var hasGSAP = (typeof window.gsap !== 'undefined') && window.gsap;
  var hasST = (typeof window.ScrollTrigger !== 'undefined') && window.ScrollTrigger;
  var hasLenis = (typeof window.Lenis !== 'undefined') && window.Lenis;

  var gsap = hasGSAP ? window.gsap : null;
  var ScrollTrigger = hasST ? window.ScrollTrigger : null;

  /* Register ScrollTrigger once if both present. */
  if (gsap && ScrollTrigger) {
    try { gsap.registerPlugin(ScrollTrigger); } catch (e) {}
  }

  /* Shared lenis handle so all sub-systems can reuse it. */
  var lenis = null;

  /* Small helpers ---------------------------------------------------------- */
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function docEl() { return document.documentElement; }
  function getScrollTop() {
    return window.pageYOffset ||
      (docEl() && docEl().scrollTop) ||
      (document.body && document.body.scrollTop) || 0;
  }
  function getMaxScroll() {
    var de = docEl();
    var sh = Math.max(
      document.body ? document.body.scrollHeight : 0,
      de ? de.scrollHeight : 0
    );
    return Math.max(0, sh - window.innerHeight);
  }

  /* =========================================================================
   * 1a) LENIS SMOOTH SCROLL
   * Init on all viewports (mobile uses defaults), unless reduceMotion or
   * Lenis missing -> native scroll, everything else still works.
   * ======================================================================= */
  (function initLenis() {
    if (!hasLenis || reduceMotion) return; // native scroll path
    try {
      lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });

      if (gsap && ScrollTrigger) {
        // Drive Lenis off the single GSAP ticker; keep ScrollTrigger synced.
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(function (t) {
          // gsap ticker time is in seconds; Lenis wants milliseconds.
          lenis.raf(t * 1000);
        });
        gsap.ticker.lagSmoothing(0);
      } else {
        // Own rAF loop when GSAP/ScrollTrigger are not available.
        var raf = function (time) {
          lenis.raf(time);
          requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
      }
    } catch (e) {
      lenis = null; // fall back to native scroll for the rest of the module
    }
  })();

  /* =========================================================================
   * 1b) ANCHOR LINKS — delegated smooth-scroll with fixed-header offset.
   * Coexists with main.js menu-close handlers: NEVER stopPropagation.
   * ======================================================================= */
  (function anchorLinks() {
    var OFFSET = -100; // account for fixed announce bar + nav pill

    document.addEventListener('click', function (ev) {
      // Respect modifier / non-primary clicks (open in new tab, etc.).
      if (ev.defaultPrevented) return;
      if (ev.button && ev.button !== 0) return;
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;

      var a = ev.target;
      while (a && a !== document) {
        if (a.tagName === 'A') break;
        a = a.parentNode;
      }
      if (!a || a.tagName !== 'A') return;

      var href = a.getAttribute('href');
      if (!href || href.charAt(0) !== '#' || href.length <= 1) return;

      var id = href.slice(1);
      var target = null;
      try { target = document.getElementById(id) || document.querySelector(href); } catch (e) { target = null; }
      if (!target) return;

      // We own the scroll for in-page anchors. Do NOT stopPropagation so
      // main.js menu-close listeners on document still fire.
      ev.preventDefault();

      try {
        if (lenis && typeof lenis.scrollTo === 'function') {
          lenis.scrollTo(target, { offset: OFFSET, duration: 1.1 });
          return;
        }
      } catch (e) {}

      // Native fallback: compute absolute position with header offset.
      try {
        var rect = target.getBoundingClientRect();
        var top = rect.top + getScrollTop() + OFFSET;
        if (top < 0) top = 0;
        if ('scrollBehavior' in docEl().style) {
          window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
        } else {
          window.scrollTo(0, top);
        }
      } catch (e) {
        // Last-resort fallback.
        try { target.scrollIntoView(reduceMotion ? true : { behavior: 'smooth' }); } catch (e2) {}
      }
    }, false); // bubble phase; coexists with other document listeners
  })();

  /* =========================================================================
   * 1c) SCROLL PROGRESS BAR  (#scrollProgress width %)
   * Driven from lenis 'scroll' if present, else rAF-throttled native scroll.
   * ======================================================================= */
  (function scrollProgress() {
    var bar = document.getElementById('scrollProgress');
    if (!bar) return;

    function update() {
      var max = getMaxScroll();
      var pct = max > 0 ? (getScrollTop() / max) * 100 : 0;
      bar.style.width = clamp(pct, 0, 100) + '%';
    }

    update(); // initial paint

    if (lenis && typeof lenis.on === 'function') {
      lenis.on('scroll', update);
    } else {
      var ticking = false;
      var onScroll = function () {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function () { update(); ticking = false; });
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', update, { passive: true });
    }
  })();

  /* =========================================================================
   * 1d) MARQUEE VELOCITY SKEW
   * SAFE APPROACH (per contract): never touch .marquee__track (CSS animates
   * its transform). Skew the nearest ancestor .marquee section instead.
   * ======================================================================= */
  (function marqueeSkew() {
    if (reduceMotion) return; // no animation loop under reduced motion

    var track = document.querySelector('.marquee__track');
    if (!track) return;

    // Walk up to the nearest .marquee ancestor (section with no animated transform).
    var host = track;
    while (host && host !== document.body) {
      if (host.classList && host.classList.contains('marquee')) break;
      host = host.parentNode;
    }
    if (!host || host === document.body || !host.classList || !host.classList.contains('marquee')) {
      return; // no safe element to skew -> skip rather than clobber the track
    }

    var MAX = 6;           // clamp +/- degrees
    var current = 0;       // displayed skew
    var targetSkew = 0;    // velocity-derived target
    var lastTop = getScrollTop();
    var running = false;
    var idleFrames = 0;

    host.style.willChange = 'transform';

    function setSkew(deg) {
      host.style.transform = 'skewX(' + deg.toFixed(3) + 'deg)';
    }

    function feedVelocity(vel) {
      // vel ~ px-ish per frame. Scale gently into a small degree range.
      targetSkew = clamp(vel * 0.06, -MAX, MAX);
      if (!running) { running = true; idleFrames = 0; requestAnimationFrame(loop); }
    }

    function loop() {
      // Ease current toward target, then decay target toward 0 (idle return).
      current += (targetSkew - current) * 0.18;
      targetSkew *= 0.86;

      if (Math.abs(current) < 0.01 && Math.abs(targetSkew) < 0.01) {
        idleFrames++;
        if (idleFrames > 4) { current = 0; setSkew(0); running = false; return; }
      } else {
        idleFrames = 0;
      }
      setSkew(current);
      requestAnimationFrame(loop);
    }

    if (lenis && typeof lenis.on === 'function') {
      lenis.on('scroll', function (e) {
        var v = (e && typeof e.velocity === 'number') ? e.velocity : 0;
        feedVelocity(v);
      });
    } else {
      var ticking = false;
      window.addEventListener('scroll', function () {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function () {
          var top = getScrollTop();
          var delta = top - lastTop;
          lastTop = top;
          feedVelocity(delta);
          ticking = false;
        });
      }, { passive: true });
    }
  })();

  /* =========================================================================
   * 1e) PARALLAX (GSAP + ScrollTrigger only) — subtle hero depth.
   * #gl drifts down, .hero__inner drifts up, scrubbed over the hero scroll.
   * ======================================================================= */
  (function parallax() {
    if (reduceMotion || isMobile) return;       // keep it calm / cheap on mobile
    if (!gsap || !ScrollTrigger) return;

    var hero = document.querySelector('.hero');
    if (!hero) return;

    try {
      var gl = document.getElementById('gl');
      if (gl) {
        gsap.to(gl, {
          yPercent: 12,
          ease: 'none',
          scrollTrigger: {
            trigger: hero,
            start: 'top top',
            end: 'bottom top',
            scrub: true
          }
        });
      }

      var inner = hero.querySelector('.hero__inner');
      if (inner) {
        gsap.to(inner, {
          yPercent: -6,
          ease: 'none',
          scrollTrigger: {
            trigger: hero,
            start: 'top top',
            end: 'bottom top',
            scrub: true
          }
        });
      }
    } catch (e) {}
  })();

})();


/* ===========================================================================
 * 2) HERO WEBGL AURORA  (raw WebGL1, no three.js)
 * Renders a slow, expensive flowing plasma on #gl. White base so dark hero
 * text stays readable; cyan/violet bands biased to the right half; top ~15%
 * kept clean for the nav. Silent bail leaves canvas hidden -> white bg.
 * =========================================================================== */
(function () {
  'use strict';

  try {
    var canvas = document.getElementById('gl');
    if (!canvas) return;

    var reduceMotion = false;
    try { reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

    // ---- WebGL context (silent bail leaves canvas hidden -> white bg) ----
    var glAttrs = { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'low-power' };
    var gl = null;
    try {
      gl = canvas.getContext('webgl', glAttrs) || canvas.getContext('experimental-webgl', glAttrs);
    } catch (e2) { gl = null; }
    if (!gl) return;

    // ---- Shaders (GLSL ES 1.00 / WebGL1) ----
    var VERT = [
      'attribute vec2 a_pos;',
      'void main(){ gl_Position = vec4(a_pos, 0.0, 1.0); }'
    ].join('\n');

    var FRAG = [
      'precision highp float;',
      'uniform vec2  u_res;',
      'uniform float u_time;',
      'uniform vec2  u_mouse;',
      '',
      // hash + value noise
      'float hash(vec2 p){',
      '  p = fract(p * vec2(123.34, 345.45));',
      '  p += dot(p, p + 34.345);',
      '  return fract(p.x * p.y);',
      '}',
      'float vnoise(vec2 p){',
      '  vec2 i = floor(p);',
      '  vec2 f = fract(p);',
      '  vec2 u = f * f * (3.0 - 2.0 * f);',
      '  float a = hash(i + vec2(0.0, 0.0));',
      '  float b = hash(i + vec2(1.0, 0.0));',
      '  float c = hash(i + vec2(0.0, 1.0));',
      '  float d = hash(i + vec2(1.0, 1.0));',
      '  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);',
      '}',
      'float fbm(vec2 p){',
      '  float v = 0.0;',
      '  float amp = 0.5;',
      '  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);',
      '  for(int i = 0; i < 5; i++){',
      '    v += amp * vnoise(p);',
      '    p = rot * p * 2.02 + 0.15;',
      '    amp *= 0.5;',
      '  }',
      '  return v;',
      '}',
      '',
      'void main(){',
      '  vec2 uv = gl_FragCoord.xy / u_res.xy;',
      '  float aspect = u_res.x / max(u_res.y, 1.0);',
      '  vec2 p = uv;',
      '  p.x *= aspect;',
      '',
      // slow organic flow, gently nudged by eased mouse
      '  float t = u_time * 0.045;',
      '  vec2 q = vec2(',
      '    fbm(p * 1.6 + vec2(0.0, t) + u_mouse * 0.18),',
      '    fbm(p * 1.6 + vec2(5.2, -t * 0.8) - u_mouse * 0.12)',
      '  );',
      '  vec2 r = vec2(',
      '    fbm(p * 1.6 + q * 1.5 + vec2(1.7, 9.2) + t * 0.6),',
      '    fbm(p * 1.6 + q * 1.5 + vec2(8.3, 2.8) - t * 0.5)',
      '  );',
      '  float f = fbm(p * 1.6 + r * 1.4);',
      '',
      // palette: near-white base + subtle cyan & violet bands
      '  vec3 white  = vec3(1.0, 1.0, 1.0);',
      '  vec3 soft   = vec3(0.961, 0.969, 0.976);',   // #f5f7f9
      '  vec3 cyan   = vec3(0.008, 0.929, 1.0);',     // #02edff
      '  vec3 violet = vec3(0.427, 0.290, 1.0);',     // #6d4aff
      '',
      '  vec3 col = mix(white, soft, smoothstep(0.30, 0.85, f));',
      '  float cyanBand   = smoothstep(0.55, 0.95, f + 0.18 * r.x);',
      '  float violetBand = smoothstep(0.60, 1.05, q.y + 0.25 * f);',
      '  col = mix(col, mix(col, cyan,   0.55), cyanBand   * 0.42);',
      '  col = mix(col, mix(col, violet, 0.55), violetBand * 0.30);',
      '',
      // bias intensity to the RIGHT half (text sits on the left)
      '  float rightBias = smoothstep(0.32, 1.0, uv.x);',
      '  col = mix(soft, col, 0.30 + 0.70 * rightBias);',
      '',
      // keep the top ~15% extra clean for the nav
      '  float topClean = smoothstep(0.85, 1.0, uv.y);',
      '  col = mix(col, white, topClean * 0.85);',
      '',
      // gentle left fade so the headline area stays calm white
      '  float leftFade = smoothstep(0.0, 0.40, uv.x);',
      '  col = mix(soft, col, 0.45 + 0.55 * leftFade);',
      '',
      // soft vignette toward edges, very subtle
      '  vec2 vc = uv - 0.5;',
      '  float vig = 1.0 - dot(vc, vc) * 0.35;',
      '  col *= clamp(vig, 0.92, 1.0);',
      '',
      '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
      '}'
    ].join('\n');

    function compile(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    var vs = compile(gl.VERTEX_SHADER, VERT);
    var fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;

    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.bindAttribLocation(prog, 0, 'a_pos');
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    // full-screen triangle
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var aPos = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    var uRes = gl.getUniformLocation(prog, 'u_res');
    var uTime = gl.getUniformLocation(prog, 'u_time');
    var uMouse = gl.getUniformLocation(prog, 'u_mouse');

    // ---- sizing (DPR capped at 2) ----
    var W = 1, H = 1;
    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var cw = canvas.clientWidth || canvas.offsetWidth || window.innerWidth;
      var ch = canvas.clientHeight || canvas.offsetHeight || window.innerHeight;
      W = Math.max(1, Math.round(cw * dpr));
      H = Math.max(1, Math.round(ch * dpr));
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }
      gl.viewport(0, 0, W, H);
    }
    resize();

    // ---- mouse easing (normalized -1..1) ----
    var mx = 0, my = 0, tmx = 0, tmy = 0;
    var fine = true;
    try { fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e3) {}

    function onMove(ev) {
      var x = ev.clientX, y = ev.clientY;
      if (x == null && ev.touches && ev.touches[0]) { x = ev.touches[0].clientX; y = ev.touches[0].clientY; }
      if (x == null) return;
      tmx = (x / Math.max(window.innerWidth, 1)) * 2 - 1;
      tmy = -((y / Math.max(window.innerHeight, 1)) * 2 - 1);
    }
    if (fine) {
      window.addEventListener('mousemove', onMove, { passive: true });
    }

    var ready = false;
    function markReady() {
      if (ready) return;
      ready = true;
      try { canvas.classList.add('is-ready'); } catch (e) {}
    }

    function drawFrame(timeSec) {
      gl.uniform2f(uRes, W, H);
      gl.uniform1f(uTime, timeSec);
      gl.uniform2f(uMouse, mx, my);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // ---- reduced motion: one static frame, no loop ----
    if (reduceMotion) {
      drawFrame(11.0);
      markReady();
      var roStatic;
      try {
        roStatic = function () { resize(); drawFrame(11.0); };
        window.addEventListener('resize', roStatic, { passive: true });
      } catch (e) {}
      return;
    }

    // ---- animation loop with IO pause ----
    var running = false;
    var rafId = 0;
    var start = (window.performance && performance.now) ? performance.now() : Date.now();
    var last = start;

    function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }

    function loop() {
      if (!running) return;
      var n = now();
      var dt = (n - last) / 1000;
      if (dt > 0.1) dt = 0.1; // clamp tab-switch spikes
      last = n;

      // ease mouse toward target
      var ease = 1 - Math.pow(0.001, dt);
      mx += (tmx - mx) * ease;
      my += (tmy - my) * ease;

      drawFrame((n - start) / 1000);
      if (!ready) markReady();
      rafId = window.requestAnimationFrame(loop);
    }

    function play() {
      if (running) return;
      running = true;
      last = now();
      rafId = window.requestAnimationFrame(loop);
    }
    function pause() {
      running = false;
      if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; }
    }

    // resize handling (debounced via rAF)
    var resizePending = false;
    function onResize() {
      if (resizePending) return;
      resizePending = true;
      window.requestAnimationFrame(function () {
        resizePending = false;
        resize();
        if (!running) drawFrame((now() - start) / 1000); // refresh while paused
      });
    }
    window.addEventListener('resize', onResize, { passive: true });

    // pause when hero is off-screen (battery)
    var hero = canvas.closest ? canvas.closest('.hero') : null;
    if (!hero) hero = canvas.parentElement || canvas;
    var io = null;
    if ('IntersectionObserver' in window) {
      try {
        io = new IntersectionObserver(function (entries) {
          for (var i = 0; i < entries.length; i++) {
            if (entries[i].isIntersecting) { play(); } else { pause(); }
          }
        }, { threshold: 0.02 });
        io.observe(hero);
      } catch (e) { io = null; }
    }

    // also pause when the whole tab is hidden
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        pause();
      } else if (!io) {
        play();
      } else {
        // let IO decide; if hero is on-screen IO won't re-fire, so nudge:
        var r = hero.getBoundingClientRect();
        if (r.bottom > 0 && r.top < (window.innerHeight || 0)) play();
      }
    });

    // kick off (IO will immediately fire if visible; start as fallback)
    if (!io) {
      play();
    } else {
      // guarantee a first paint even before IO callback lands
      drawFrame(0);
      markReady();
    }
  } catch (err) {
    // never block the rest of the page
  }
})();


/* ===========================================================================
 * 3) PREMIUM CUSTOM CURSOR  (purely additive; runs after main.js)
 * - Active only when (fine pointer && !reduce-motion); else no-op.
 * - Dot: instant follow.  Ring: smooth lerp via single rAF loop.
 * - Hover states via document-level delegation (binds once).
 * - Hides on window leave / blur, restores on re-enter.
 * NOTE: body.premium is added once at the top of this file (section 0); this
 *       module keeps an idempotent safety add but no longer owns the gate.
 * =========================================================================== */
(function () {
  'use strict';
  try {
    var reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
    // Leave the native cursor alone on touch / coarse pointers or reduced-motion.
    if (!fine || reduceMotion) { return; }

    var doc = document;
    var body = doc.body;
    if (!body) { return; }

    // body.premium (which hides main.js's old .cursor-dot/.cursor-ring) is set
    // in section 0; ensure it is present here too (idempotent safety net).
    body.classList.add('premium');

    // Create the two cursor elements (styling already lives in CSS).
    var dot = doc.createElement('div');
    dot.className = 'pc-dot';

    var ring = doc.createElement('div');
    ring.className = 'pc-ring';

    var label = doc.createElement('span');
    label.className = 'pc-ring__label';
    label.textContent = 'Play';
    ring.appendChild(label);

    body.appendChild(dot);
    body.appendChild(ring);

    // State.
    var dotX = window.innerWidth / 2, dotY = window.innerHeight / 2;
    var ringX = dotX, ringY = dotY;
    var hasMoved = false;   // becomes true on first pointer move -> fades cursor in
    var visible = true;     // tracks in/out of the window
    var rafId = 0;

    // Hover targets.
    var HOT_SEL = 'a, button, summary, [data-tilt], input, [role="button"]';
    var VIEW_SEL = '.vid__frame, #heroVideoFrame';

    function onMove(e) {
      dotX = e.clientX;
      dotY = e.clientY;
      // Dot follows instantly. CSS owns the centering margins; we only translate.
      dot.style.transform = 'translate(' + dotX + 'px,' + dotY + 'px)';

      if (!hasMoved) {
        hasMoved = true;
        // Snap the ring to the pointer on first move so it doesn't drift in from the corner.
        ringX = dotX; ringY = dotY;
        body.classList.add('has-pc');   // existing CSS fades both in
      }
      if (!visible) {
        visible = true;
        body.classList.add('has-pc');
      }
    }

    // Single rAF loop: ring eases toward the dot (~0.16 lerp).
    function loop() {
      ringX += (dotX - ringX) * 0.16;
      ringY += (dotY - ringY) * 0.16;
      ring.style.transform = 'translate(' + ringX + 'px,' + ringY + 'px)';
      rafId = window.requestAnimationFrame(loop);
    }

    // Delegated hover state (binds once; works for dynamically added nodes).
    function onOver(e) {
      var t = e.target;
      if (!t || !t.closest) { return; }
      if (t.closest(VIEW_SEL)) {
        // Video facades: PLAY-label state. Keep is-hot for the scale-up.
        ring.classList.add('is-view');
        ring.classList.add('is-hot');
      } else if (t.closest(HOT_SEL)) {
        ring.classList.add('is-hot');
        ring.classList.remove('is-view');
      }
    }

    function onOut(e) {
      // Only clear a state if we are NOT moving into another element of the same kind
      // (prevents flicker when traversing nested interactive nodes).
      var to = e.relatedTarget;
      var stillHot = to && to.closest && to.closest(HOT_SEL);
      var stillView = to && to.closest && to.closest(VIEW_SEL);
      if (!stillView) { ring.classList.remove('is-view'); }
      if (!stillHot && !stillView) { ring.classList.remove('is-hot'); }
    }

    // Hide when the pointer truly leaves the window; restore on re-enter.
    function onLeaveWindow(e) {
      // If relatedTarget exists, the pointer only crossed into a child element, not out of the page.
      if (e.relatedTarget || e.toElement) { return; }
      visible = false;
      body.classList.remove('has-pc');
    }
    function onEnterWindow() {
      if (!visible) {
        visible = true;
        if (hasMoved) { body.classList.add('has-pc'); }
      }
    }

    doc.addEventListener('mousemove', onMove, { passive: true });
    doc.addEventListener('mouseover', onOver, { passive: true });
    doc.addEventListener('mouseout', onOut, { passive: true });
    doc.documentElement.addEventListener('mouseleave', onLeaveWindow, { passive: true });
    doc.documentElement.addEventListener('mouseenter', onEnterWindow, { passive: true });
    window.addEventListener('blur', function () {
      visible = false;
      body.classList.remove('has-pc');
    }, { passive: true });

    rafId = window.requestAnimationFrame(loop);
  } catch (err) {
    if (window.console && console.warn) { console.warn('[pc] cursor init failed', err); }
  }
})();


/* ===========================================================================
 * 4) TEXT ENGINE
 * - Char split (preserves <em>, <br>, whitespace)
 * - GSAP hero intro timeline
 * - Cursor-repel physics (desktop, shared rAF, IO-gated)
 * NOTE: body.premium is added once at the top of this file (section 0). This
 *       module does NOT add it (so the gate stays a single, unambiguous
 *       fine && !reduceMotion). The verified CSS forces the hero visible under
 *       body.premium, so the hero always shows; the GSAP intro only animates
 *       0 -> 1 and force-shows on completion / timeout / error.
 * =========================================================================== */
(function () {
  "use strict";

  /* ---------- guards ---------- */
  var reduceMotion = false, fine = false;
  try { reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  try { fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches; } catch (e) {}
  var isMobile = window.innerWidth <= 900;
  var hasGsap = typeof window.gsap !== "undefined" && window.gsap;

  /* ============================================================
     1) CHAR SPLIT
     Wrap every visible character of a heading in <span class="char">,
     preserving child <em>/<strong>/<b> (recurse), <br> (kept as-is),
     and whitespace (kept as plain text so it never collapses).
     ============================================================ */

  function isBreak(node) {
    return node.nodeType === 1 && node.tagName === "BR";
  }

  // Wrap a single text node's characters into .char spans, preserving whitespace runs.
  function splitTextNode(textNode, charBag) {
    var text = textNode.nodeValue;
    if (text == null) return;
    var frag = document.createDocumentFragment();
    var i, ch;
    var buf = ""; // accumulates whitespace to emit as plain text node (no collapse)

    function flushWhitespace() {
      if (buf) {
        frag.appendChild(document.createTextNode(buf));
        buf = "";
      }
    }

    for (i = 0; i < text.length; i++) {
      ch = text.charAt(i);
      // spaces/tabs/newlines + nbsp stay as plain text so wrapping/spacing is natural
      if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r" || ch === " ") {
        buf += ch;
        continue;
      }
      flushWhitespace();
      var span = document.createElement("span");
      span.className = "char";
      span.textContent = ch;
      frag.appendChild(span);
      charBag.push(span);
    }
    flushWhitespace();

    if (textNode.parentNode) {
      textNode.parentNode.replaceChild(frag, textNode);
    }
  }

  // Recurse through an element's children: split text, keep <br>, descend into
  // inline wrappers (em/strong/b/i/span) so their CSS survives intact.
  function splitElement(el, charBag) {
    var kids = Array.prototype.slice.call(el.childNodes); // snapshot (we mutate)
    for (var k = 0; k < kids.length; k++) {
      var node = kids[k];
      if (node.nodeType === 3) {
        splitTextNode(node, charBag);
      } else if (node.nodeType === 1) {
        if (isBreak(node)) continue; // keep <br> exactly as-is
        if (node.classList && node.classList.contains("char")) {
          charBag.push(node); // already split (idempotency guard)
          continue;
        }
        splitElement(node, charBag); // recurse into inline wrappers
      }
    }
  }

  // Split a heading once; cache resulting chars on the element.
  function splitHeading(el) {
    if (!el || el.__charSplit) return el.__chars || [];
    var bag = [];
    try {
      splitElement(el, bag);
      el.__charSplit = true;
      el.__chars = bag;
    } catch (e) {
      el.__charSplit = true;
      el.__chars = [];
    }
    return el.__chars;
  }

  // Collect heading targets (cta__title may be absent — querySelectorAll guards that).
  var headingEls = [];
  try {
    var heroLines = document.querySelectorAll(".hero__title .hero__line");
    Array.prototype.forEach.call(heroLines, function (n) { headingEls.push(n); });
    var others = document.querySelectorAll("h2.section__title, h2.roi__head, h2.closing__title, h2.cta__title");
    Array.prototype.forEach.call(others, function (n) { headingEls.push(n); });
  } catch (e) {}

  headingEls.forEach(function (el) { splitHeading(el); });

  // All hero-title chars in order (for the intro tween).
  var heroChars = [];
  try {
    var hl = document.querySelectorAll(".hero__title .hero__line");
    Array.prototype.forEach.call(hl, function (line) {
      var c = line.__chars || [];
      for (var j = 0; j < c.length; j++) heroChars.push(c[j]);
    });
  } catch (e) {}

  /* ============================================================
     2) HERO INTRO (GSAP) — runs on load
     ============================================================ */

  var introDone = !hasGsap; // if no gsap, nothing tweens
  var HERO_REPEL_DELAY = 1500; // ms after load: hero intro fully settled before repel measures + enables

  function forceShowHero() {
    // Safety net: clear any leftover inline opacity/transform from a partial/failed intro.
    try {
      var bits = document.querySelectorAll(
        ".hero__chip, .hero__hook, .hero__ctas, #heroVideo, .hero__meta"
      );
      Array.prototype.forEach.call(bits, function (el) {
        el.style.opacity = "";
        el.style.transform = "";
      });
      for (var i = 0; i < heroChars.length; i++) {
        heroChars[i].style.opacity = "";
        heroChars[i].style.transform = "";
      }
    } catch (e) {}
  }

  function runHeroIntro() {
    if (!hasGsap) return; // leave main.js IO reveals to show the hero
    var gsap = window.gsap;

    try {
      var chip = document.querySelector(".hero__chip");
      var hook = document.querySelector(".hero__hook");
      var ctas = document.querySelector(".hero__ctas");
      var hvid = document.getElementById("heroVideo");
      var meta = document.querySelector(".hero__meta");
      var tail = [hook, ctas, hvid, meta].filter(Boolean);

      if (reduceMotion) {
        forceShowHero(); // minimum: just make everything visible, no animation
        introDone = true;
        return;
      }

      var tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        onComplete: function () { introDone = true; forceShowHero(); }
      });

      if (chip) {
        tl.fromTo(chip, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7 }, 0);
      }
      if (heroChars.length) {
        tl.fromTo(heroChars,
          { yPercent: 110, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.9, ease: "power4.out", stagger: 0.018 },
          chip ? 0.18 : 0
        );
      }
      if (tail.length) {
        tl.fromTo(tail, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.09 }, "-=0.35");
      }

      // Absolute safety: if the timeline never completes, force-show after expected duration.
      setTimeout(function () {
        if (!introDone) { introDone = true; forceShowHero(); }
      }, 2600);
    } catch (e) {
      introDone = true;
      forceShowHero(); // any failure -> guarantee hero is visible
    }
  }

  if (document.readyState === "complete") {
    runHeroIntro();
  } else {
    window.addEventListener("load", runHeroIntro, { once: true });
  }

  /* ============================================================
     3) CURSOR-REPEL — desktop only (fine && !reduceMotion), shared rAF.
        Chars in ON-SCREEN headings push away from the pointer.
        - IO gates which headings are "active" (only process visible ones)
        - per-char center cached relative to heading at setup + on resize + fonts ready
        - per frame: read each active heading's bounding rect ONCE
     ============================================================ */

  (function repelEngine() {
    if (!fine || reduceMotion || isMobile) return;

    var RADIUS = 120;   // px influence radius
    var MAX_PUSH = 26;  // px max displacement
    var LERP = 0.15;    // spring easing toward target

    var headings = [];

    function buildCharRecords(headingEl) {
      var chars = headingEl.__chars || [];
      var recs = [];
      for (var i = 0; i < chars.length; i++) {
        recs.push({ el: chars[i], cx: 0, cy: 0, dx: 0, dy: 0, tx: 0, ty: 0 });
      }
      return recs;
    }

    headingEls.forEach(function (el) {
      headings.push({
        el: el,
        active: false,   // toggled by IO (on-screen?)
        enabled: false,  // intro-gated (hero waits; others enable immediately)
        measured: false, // lazily measured the first at-rest, on-screen frame
        chars: buildCharRecords(el)
      });
    });

    // Cache each char's center RELATIVE to its heading box (so per-frame reads only the heading).
    // CRITICAL: this must run when the heading is at REST (no GSAP intro offset, no .reveal
    // translate) and after web fonts have settled — otherwise the cached centers are wrong.
    // We therefore measure LAZILY (see the loop): the first frame a heading is both active
    // (on-screen, so main.js has cleared its .reveal transform) and enabled (hero intro done),
    // its chars are guaranteed to be at rest. We clear any residual char transform first.
    function measureHeading(h) {
      try {
        var i, c;
        for (i = 0; i < h.chars.length; i++) {
          c = h.chars[i];
          c.dx = 0; c.dy = 0; c.tx = 0; c.ty = 0;
          c.el.style.transform = "";
        }
        var hb = h.el.getBoundingClientRect();
        for (i = 0; i < h.chars.length; i++) {
          c = h.chars[i];
          var cb = c.el.getBoundingClientRect();
          c.cx = cb.left + cb.width / 2 - hb.left;
          c.cy = cb.top + cb.height / 2 - hb.top;
        }
      } catch (e) {}
    }
    function remeasureAll() {
      for (var i = 0; i < headings.length; i++) headings[i].measured = false;
    }
    // Re-measure when web fonts finish (metrics shift after fontshare/google load).
    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === "function") {
      document.fonts.ready.then(function () { remeasureAll(); });
    }
    // Re-measure on resize (debounced) — invalidate so the loop re-measures lazily at rest.
    var rzTimer = null;
    window.addEventListener("resize", function () {
      if (rzTimer) clearTimeout(rzTimer);
      rzTimer = setTimeout(remeasureAll, 140);
    });

    // IO: only process chars of on-screen headings.
    try {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          for (var i = 0; i < headings.length; i++) {
            if (headings[i].el === en.target) { headings[i].active = en.isIntersecting; break; }
          }
        });
      }, { threshold: 0, rootMargin: "10% 0px 10% 0px" });
      headings.forEach(function (h) { io.observe(h.el); });
    } catch (e) {
      headings.forEach(function (h) { h.active = true; }); // no IO support: process all
    }

    // Enable repel per heading: hero waits ~HERO_REPEL_DELAY (after intro reveals it);
    // non-hero headings reveal via main.js IO, so enable immediately.
    headings.forEach(function (h) {
      var isHero = h.el.classList && h.el.classList.contains("hero__line");
      if (isHero) {
        if (document.readyState === "complete") {
          setTimeout(function () { h.enabled = true; }, HERO_REPEL_DELAY);
        } else {
          window.addEventListener("load", function () {
            setTimeout(function () { h.enabled = true; }, HERO_REPEL_DELAY);
          }, { once: true });
        }
      } else {
        h.enabled = true;
      }
    });

    // Pointer tracking.
    var px = -9999, py = -9999, hasPointer = false;
    window.addEventListener("mousemove", function (e) {
      px = e.clientX; py = e.clientY; hasPointer = true;
    }, { passive: true });
    window.addEventListener("mouseleave", function () { hasPointer = false; }, { passive: true });

    // Settle a heading's chars back to rest (used when inactive/disabled).
    function settleHeading(head) {
      var chars = head.chars;
      for (var i = 0; i < chars.length; i++) {
        var c = chars[i];
        if (c.dx === 0 && c.dy === 0 && c.tx === 0 && c.ty === 0) continue;
        c.tx = 0; c.ty = 0;
        c.dx += (0 - c.dx) * LERP;
        c.dy += (0 - c.dy) * LERP;
        if (Math.abs(c.dx) < 0.01 && Math.abs(c.dy) < 0.01) {
          c.dx = 0; c.dy = 0;
          c.el.style.transform = "";
        } else {
          c.el.style.transform = "translate(" + c.dx.toFixed(2) + "px," + c.dy.toFixed(2) + "px)";
        }
      }
    }

    // Shared rAF loop.
    var running = false;
    function loop() {
      for (var h = 0; h < headings.length; h++) {
        var head = headings[h];
        if (!head.active || !head.enabled) { settleHeading(head); continue; }

        // Lazily measure the first frame this heading is active+enabled (i.e. on-screen
        // and at rest). This is the ONLY correct moment to cache char centers.
        if (!head.measured) { measureHeading(head); head.measured = true; }

        var hb = head.el.getBoundingClientRect(); // read heading rect ONCE per frame
        var pointerInRange =
          hasPointer &&
          px > hb.left - RADIUS && px < hb.right + RADIUS &&
          py > hb.top - RADIUS && py < hb.bottom + RADIUS;

        var chars = head.chars;
        for (var i = 0; i < chars.length; i++) {
          var c = chars[i];
          if (pointerInRange) {
            var ax = hb.left + c.cx; // char center = heading origin + cached relative center
            var ay = hb.top + c.cy;
            var vx = ax - px, vy = ay - py;
            var dist = Math.sqrt(vx * vx + vy * vy);
            if (dist < RADIUS && dist > 0.0001) {
              var mag = ((RADIUS - dist) / RADIUS) * MAX_PUSH; // (radius-dist)/radius * MAX_PUSH
              c.tx = (vx / dist) * mag;
              c.ty = (vy / dist) * mag;
            } else { c.tx = 0; c.ty = 0; }
          } else { c.tx = 0; c.ty = 0; }

          c.dx += (c.tx - c.dx) * LERP; // spring toward target
          c.dy += (c.ty - c.dy) * LERP;

          if (Math.abs(c.dx) < 0.01 && Math.abs(c.dy) < 0.01 && c.tx === 0 && c.ty === 0) {
            if (c.dx !== 0 || c.dy !== 0) { c.dx = 0; c.dy = 0; c.el.style.transform = ""; }
          } else {
            c.el.style.transform = "translate(" + c.dx.toFixed(2) + "px," + c.dy.toFixed(2) + "px)";
          }
        }
      }
      requestAnimationFrame(loop);
    }

    function start() {
      if (running) return;
      running = true;
      requestAnimationFrame(loop);
    }
    if (document.readyState === "complete") {
      start();
    } else {
      window.addEventListener("load", start, { once: true });
    }
  })();

})();

/* ===========================================================================
 * 5) TILT + SPOTLIGHT ENGINE  (added 15 Jun — the cursor-reactive cards)
 * Cards with [data-tilt] rotate in 3D toward the pointer; [data-spot] cards
 * also drive a cyan spotlight (--mx/--my) that follows the cursor.
 * Desktop pointer only. Purely additive. Guarded; one failure is contained.
 * =========================================================================== */
(function () {
  'use strict';
  try {
    var reduceMotion = false, fine = false;
    try { reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    try { fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
    if (!fine || reduceMotion) return;

    var cards = document.querySelectorAll('[data-tilt]');
    if (!cards.length) return;

    Array.prototype.forEach.call(cards, function (card) {
      var spot = card.hasAttribute('data-spot');
      var raf = null, lastE = null, hovering = false;

      function apply() {
        raf = null;
        if (!lastE || !hovering) return;
        var r = card.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return;
        var px = (lastE.clientX - r.left) / r.width;   // 0..1
        var py = (lastE.clientY - r.top) / r.height;   // 0..1
        var nx = px * 2 - 1;                           // -1..1
        var ny = py * 2 - 1;
        // smaller cards tilt more; big panels stay subtle
        var max = r.width > 680 ? 3.2 : 6;
        var ry = nx * max;          // rotateY follows horizontal
        var rx = -ny * max;         // rotateX follows vertical (inverted)
        card.style.transform =
          'perspective(950px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' +
          ry.toFixed(2) + 'deg) translateZ(0)';
        if (spot) {
          card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
          card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        }
      }

      card.addEventListener('pointerenter', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        if (window.innerWidth <= 900) return;
        hovering = true;
        card.classList.add('is-tilting');
        lastE = e;
        if (!raf) raf = requestAnimationFrame(apply);
      });
      card.addEventListener('pointermove', function (e) {
        if (!hovering) return;
        lastE = e;
        if (!raf) raf = requestAnimationFrame(apply);
      }, { passive: true });
      card.addEventListener('pointerleave', function () {
        hovering = false;
        card.classList.remove('is-tilting');
        card.style.transform = '';
        if (spot) { card.style.removeProperty('--mx'); card.style.removeProperty('--my'); }
      });
    });
  } catch (e) { /* tilt is non-critical; never block the page */ }
})();
