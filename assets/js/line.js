/* Line pages (_layouts/line.html). "← Back to the spectrum", and the site name in the header, return to the homepage,
   which zooms back out of this page's line (assets/js/home.js plays it). The note in sessionStorage tells the homepage which line to zoom out of,
   and, after a dive, which star was showing and where the page was scrolled. */
(function () {
    var banner = document.querySelector(".line-banner");
    var back = banner && banner.querySelector(".line-banner-back");
    if (!back) return;
    var key = banner.dataset.line;

    function stored() {
        try { return JSON.parse(sessionStorage.getItem("dive") || "null"); } catch (e) { return null; }
    }
    function store(o) {
        try { sessionStorage.setItem("dive", JSON.stringify(o)); } catch (e) {}
    }

    // The arrival animation (the dive-in class set in line.html) plays once, not again on a reload
    var s = stored();
    if (s && s.key === key && !s.arrived) {
        s.arrived = true;
        store(s);
    }

    function surface(e) {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        e.preventDefault();
        var link = e.currentTarget, s = stored() || {}, dived = s.key === key, ref = null;
        try { ref = document.referrer && new URL(document.referrer); } catch (err) {}
        // Straight back to the homepage we came from, so it returns as it was (scroll, chosen star)
        var fromHome = dived && ref && ref.origin === location.origin && ref.pathname === link.pathname && history.length > 1;
        store({ key: key, back: true, t: Date.now(), star: dived ? s.star : null, scrollY: dived ? s.scrollY : null, arrived: true });
        if (fromHome) history.back();
        else location.href = link.href;
    }

    back.addEventListener("click", surface);
    document.querySelectorAll(".site-header .site-title").forEach(function (a) {
        a.addEventListener("click", surface);
    });
})();
