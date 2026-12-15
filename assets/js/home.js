/* Homepage spectrum: swap between the precomputed example stars (see _scripts/home_spectra.py). */
(function () {
    var data = document.getElementById("spectra-data");
    var chips = document.querySelector(".star-chips");
    var flux = document.querySelector(".spectrum-flux");
    var meta = document.querySelector(".star-meta");
    if (!data || !chips || !flux) return;

    var stars = JSON.parse(data.textContent);
    // Setting d as a CSS property lets the line animate between stars where browsers support it.
    var cssD = window.CSS && CSS.supports && CSS.supports("d", 'path("M0 0")');

    chips.hidden = false;
    chips.addEventListener("click", function (e) {
        var chip = e.target.closest(".star-chip");
        if (!chip) return;
        var star = stars[+chip.dataset.star];

        flux.setAttribute("d", star.d);
        if (cssD) flux.style.d = 'path("' + star.d + '")';
        if (meta) meta.textContent = star.meta;

        chips.querySelectorAll(".star-chip").forEach(function (c) {
            c.setAttribute("aria-pressed", String(c === chip));
        });
    });
})();
