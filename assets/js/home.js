/* Homepage spectrum.
   1. The star chips swap between the precomputed example stars (see _scripts/home_spectra.py).
   2. "Into the line": a label on the spectrum zooms the plot into its absorption line until the line fills the header
      of that page (_layouts/line.html), then opens the page. "← Back to the spectrum" there (assets/js/line.js), or the
      browser's back button, brings you back here and plays it in reverse.
   The last frame has to match the page's header exactly, so the geometry here follows banner() in
   _scripts/home_spectra.py and the .line-banner rules in assets/css/style.css. */
(function () {
    var starsEl = document.getElementById("spectra-data");
    var chips = document.querySelector(".star-chips");
    var flux = document.querySelector(".spectrum-flux");
    var meta = document.querySelector(".star-meta");
    if (!starsEl || !chips || !flux) return unhide();

    var stars = JSON.parse(starsEl.textContent);
    // Setting d as a CSS property lets the line animate between stars where browsers support it.
    var cssD = window.CSS && CSS.supports && CSS.supports("d", 'path("M0 0")');
    var current = 0;

    function showStar(i) {
        var star = stars[i];
        if (!star) return;
        current = i;
        flux.setAttribute("d", star.d);
        if (cssD) flux.style.d = 'path("' + star.d + '")';
        if (meta) meta.textContent = star.meta;
        chips.querySelectorAll(".star-chip").forEach(function (c) {
            c.setAttribute("aria-pressed", String(+c.dataset.star === i));
        });
    }

    chips.hidden = false;
    chips.addEventListener("click", function (e) {
        var chip = e.target.closest(".star-chip");
        if (chip) showStar(+chip.dataset.star);
    });


    /* ---------------- Into the line ---------------- */

    var diveEl = document.getElementById("dive-data");
    var plot = document.querySelector(".spectrum-plot");
    if (!diveEl || !plot || !window.requestAnimationFrame) return unhide();

    var D = JSON.parse(diveEl.textContent);
    var F = D.flux.map(function (s) {   // full-resolution flux of each star, stored as integers × 10⁴
        return s.split(",").map(function (v) { return v / 10000; });
    });
    var NPIX = F[0].length, SPAN = (NPIX - 1) * D.dwl;   // pixels and Å across the plot
    var pages = {};
    D.pages.forEach(function (p) { pages[p.key] = p; });

    var reduced = matchMedia("(prefers-reduced-motion: reduce)");
    var phone = matchMedia("(max-width: 760px)");
    var HEADER_H = 65;   // the sticky .site-header of the inner pages: 64px and its border
    var N = 480;         // points per frame, as in the homepage paths
    var run = null;      // the animation playing, if any

    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2; }
    function stored() {
        try { return JSON.parse(sessionStorage.getItem("dive") || "null"); } catch (e) { return null; }
    }
    function store(o) {
        try { sessionStorage.setItem("dive", JSON.stringify(o)); } catch (e) {}
    }

    // Where a line page puts its header and title, in viewport pixels (.line-banner in style.css)
    function header(p) {
        var vw = document.documentElement.clientWidth, ph = phone.matches;
        return {
            x: 0, y: HEADER_H, w: vw, h: ph ? 280 : 340,
            top: ph ? D.phoneTop : p.top,   // how far down the line's continuum hangs, as a fraction of the header
            titleY: HEADER_H + (ph ? 48 : 72),
            titleSize: ph ? clamp(vw * 0.09, 32, 48) : clamp(vw * 0.05, 40, 64)
        };
    }

    function px(A, k) { return A[clamp(k, 0, NPIX - 1)]; }

    // Catmull-Rom through the pixels at fractional pixel u, as catmull_rom() in home_spectra.py
    function at(A, u) {
        var i = Math.floor(u), t = u - i;
        var p0 = px(A, i - 1), p1 = px(A, i), p2 = px(A, i + 1), p3 = px(A, i + 2);
        return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
    }

    /* The line at z, from 0 (the homepage plot) to 1 (the page header): the window narrows geometrically from the
       whole range to the page's ±W Å while the line slides to the middle, the box grows from the plot to the header,
       and the flux scale stretches to the header's. m morphs the star into the one the page shows. */
    function curve(r, z, m) {
        var p = r.page, H = header(p), box = plot.getBoundingClientRect();
        var R = {
            x: lerp(box.left, H.x, z), y: lerp(box.top, H.y, z),
            w: lerp(box.width, H.w, z), h: lerp(box.height, H.h, z)
        };
        var half = SPAN / 2 * Math.pow(p.W / (SPAN / 2), z);
        var s0 = (p.c - D.wl0) / SPAN, s = s0 + (0.5 - s0) * z;               // the line's place across the box
        var lo = (p.c - s * 2 * half - D.wl0) / D.dwl, n = 2 * half / D.dwl;   // the window, in pixels
        var fT = lerp(D.fluxTop, p.fT, z), fB = lerp(D.fluxBot, p.fB, z), top = lerp(0, H.top, z);
        var A = F[r.from], B = F[r.to], per = n / N, pts = [], i, k, f, u;

        for (i = 0; i < N; i++) {
            if (per > 1) {   // several pixels per point: keep the deepest, as the homepage paths do, so cores stay deep
                var k0 = Math.floor(lo + i * per), k1 = Math.max(k0 + 1, Math.floor(lo + (i + 1) * per));
                var mn = 9, sum = 0;
                for (k = k0; k < k1; k++) {
                    f = lerp(px(A, k), px(B, k), m);
                    if (f < mn) mn = f;
                    sum += f;
                }
                f = mn < 0.97 ? mn : sum / (k1 - k0);
                u = ((k0 + k1 - 1) / 2 - lo) / n;
            } else {
                k = lo + i * n / (N - 1);
                f = lerp(at(A, k), at(B, k), m);
                u = i / (N - 1);
            }
            pts.push((R.x + u * R.w).toFixed(1) + " " + (R.y + R.h * (top + (fT - f) / (fT - fB) * (1 - top))).toFixed(1));
        }
        var d = "M" + pts.join("L"), bottom = (R.y + R.h).toFixed(1);
        return { d: d, fill: d + "L" + (R.x + R.w).toFixed(1) + " " + bottom + "L" + R.x.toFixed(1) + " " + bottom + "Z", H: H };
    }

    // The overlay the animation plays in: a background, a copy of the inner pages' header, the line and the title
    function overlay(r) {
        var o = document.createElement("div");
        o.className = "dive";
        o.setAttribute("aria-hidden", "true");
        o.innerHTML = '<div class="dive-bg"></div>' +
            '<svg class="dive-svg"><defs><linearGradient id="dive-fill" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" stop-color="#F0A458" stop-opacity="0.2"></stop><stop offset="1" stop-color="#F0A458" stop-opacity="0"></stop>' +
            '</linearGradient></defs><path class="dive-under" fill="url(#dive-fill)"></path><path class="dive-curve"></path></svg>' +
            '<div class="dive-title"></div>';
        var head = document.querySelector(".site-header").cloneNode(true);
        head.querySelectorAll("[id]").forEach(function (el) { el.removeAttribute("id"); });
        head.querySelectorAll("nav").forEach(function (el) { el.classList.remove("open"); });
        head.querySelectorAll("nav a").forEach(function (a) {
            if (a.pathname === r.label.pathname) a.setAttribute("aria-current", "page");
            else a.removeAttribute("aria-current");
        });
        o.insertBefore(head, o.children[1]);
        document.body.appendChild(o);
        var title = o.querySelector(".dive-title");
        title.textContent = r.page.name;
        return { bg: o.children[0], head: head, under: o.querySelector(".dive-under"), line: o.querySelector(".dive-curve"), title: title };
    }

    // Draw the frame at P: 0 the homepage, 1 the page header. Both directions use it.
    function draw(r, P) {
        var z = ease(P), c = curve(r, z, ease(clamp(P / 0.6, 0, 1))), o = r.o, H = c.H;
        o.line.setAttribute("d", c.d);
        o.line.style.strokeWidth = lerp(1.75, 2.5, z) + "px";
        o.under.setAttribute("d", c.fill);
        o.under.style.opacity = z;
        o.bg.style.opacity = clamp(P / 0.35, 0, 1);
        o.head.style.opacity = clamp((P - 0.6) / 0.4, 0, 1);

        // The title flies between the label and where the page's <h1> sits
        var dest = r.label.querySelector(".dest"), from = dest && dest.offsetWidth ? dest : r.label;
        var b = from.getBoundingClientRect(), size = parseFloat(getComputedStyle(from).fontSize);
        o.title.style.fontSize = H.titleSize + "px";
        var x1 = (H.w - o.title.offsetWidth) / 2, s = lerp(size / H.titleSize, 1, z);
        o.title.style.transform = "translate(" + lerp(b.left, x1, z).toFixed(1) + "px," +
            lerp(b.top + (b.height - size) / 2, H.titleY, z).toFixed(1) + "px) scale(" + s.toFixed(4) + ")";
        o.title.style.opacity = from === dest ? 1 : clamp(P / 0.5, 0, 1);   // on phones the labels show no page name
    }

    function play(r, dir, done) {
        var t0 = null, dur = phone.matches ? 1000 : 1200;
        r.label.classList.add("diving");
        flux.style.visibility = "hidden";
        (function frame(t) {
            if (run !== r) return;
            if (t0 === null) t0 = t;
            var q = clamp((t - t0) / dur, 0, 1);
            draw(r, dir > 0 ? q : 1 - q);
            if (q < 1) requestAnimationFrame(frame);
            else done();
        })(performance.now());
    }

    // Put the homepage back as it was, without an overlay
    function reset() {
        run = null;
        document.querySelectorAll(".dive").forEach(function (el) { el.remove(); });
        document.querySelectorAll(".line-label.diving").forEach(function (el) { el.classList.remove("diving"); });
        flux.style.visibility = "";
        unhide();
    }

    // Into the line, then open its page
    function dive(label) {
        var p = pages[label.dataset.line];
        reset();
        var r = run = { page: p, label: label, from: current, to: p.star };
        r.o = overlay(r);
        play(r, 1, function () {
            store({ key: p.key, t: Date.now(), star: current, scrollY: window.scrollY });
            location.href = label.href;
        });
    }

    // Out of the line, back to the spectrum
    function surface(key) {
        var p = pages[key], label = document.querySelector('.line-label[data-line="' + key + '"]');
        reset();
        if (!p || !label) return;
        var r = run = { page: p, label: label, from: current, to: p.star };
        r.o = overlay(r);
        draw(r, 1);
        unhide();
        play(r, -1, reset);
    }

    document.addEventListener("click", function (e) {
        var label = e.target.closest && e.target.closest(".line-label[data-line]");
        if (!label || !pages[label.dataset.line] || reduced.matches) return;
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        if (!(run && run.label === label)) dive(label);
    });

    // Fetch a page while its label is hovered or focused, so it is ready when the dive ends
    var fetched = {};
    function prefetch(e) {
        var label = e.target.closest && e.target.closest(".line-label[data-line]");
        if (!label || fetched[label.href]) return;
        fetched[label.href] = true;
        var link = document.createElement("link");
        link.rel = "prefetch";
        link.href = label.href;
        document.head.appendChild(link);
    }
    ["pointerover", "focusin", "touchstart"].forEach(function (type) {
        document.addEventListener(type, prefetch, { passive: true });
    });

    // Arriving from a line page's back link, or by the browser's back button after a dive
    function arrive(restored) {
        var s = stored(), left = document.querySelector(".dive");
        var back = s && s.back && Date.now() - s.t < 10000;
        if (!s || !pages[s.key] || reduced.matches || !(back || (restored && left))) return reset();
        if (!restored) {   // a fresh load starts on the Sun and at the top
            if (s.star != null) showStar(s.star);
            if (s.scrollY != null) window.scrollTo(0, s.scrollY);
            else plot.scrollIntoView({ block: "center" });
        }
        s.back = false;
        store(s);
        surface(s.key);
    }

    window.addEventListener("pageshow", function (e) {
        if (e.persisted) arrive(true);   // restored from the back-forward cache, still showing the dive's last frame
    });
    arrive(false);

    function unhide() { document.documentElement.classList.remove("dive-back"); }
})();
