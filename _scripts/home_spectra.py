"""Precompute the homepage spectra and the line headers of the inner pages from the browser emulator.

Runs the red-arm network in assets/data/emulator_red.json for each of its example stars and writes
_data/home_spectra.json:
  stars   one SVG path per star for the homepage plot (viewBox 0 0 1000 200) plus a label line
  pages   one absorption line per page (PAGES below): where it sits on the homepage plot, and its zoomed
          header path for wide screens (viewBox 0 0 1000 340) and phones (0 0 1000 280)
  dive    what assets/js/home.js needs to zoom from the homepage plot into a page's line: the full-resolution
          flux of every star and each page's zoom window, so its last frame matches that page's header
The homepage inlines these, so it never has to download the 1.6 MB emulator.

Re-run after rebuilding the emulator or changing PAGES:  python3 _scripts/home_spectra.py
(Jekyll skips folders that start with an underscore, so this script is not published.)
"""
import base64
import json
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "data" / "emulator_red.json"
OUT = ROOT / "_data" / "home_spectra.json"

N_POINTS = 480            # points per homepage path; the minimum in each bin is kept so line cores stay deep
FLUX_TOP, FLUX_BOT = 1.08, 0.28   # flux at the top and bottom of the homepage viewBox
BANNER_H, BANNER_H_PHONE = 340, 280   # header heights, as --banner-h in style.css
PHONE_TOP = 0.5           # on phones every header line hangs below the title: its continuum sits halfway down
N_BANNER = 300            # points per header path

# One line per page. W is the zoom window's half-width in Å, chosen so the title fits inside the line on wide
# screens; top > 0 drops the line below the title instead (Ti I is too narrow for "Talks & workshops").
# place: the label sits above the homepage plot (main pages) or below it (smaller pages).
PAGES = [
    dict(key="research", name="Research", url="/research/", ion="Ca II", wl="8498.02", W=2.7, star="Sun", place="above"),
    dict(key="talks", name="Talks & workshops", label="Talks", url="/talks/", ion="Ti I", wl="8518", W=2.1,
         star="Red giant", place="below", top=0.46),
    dict(key="publications", name="Publications", url="/publications/", ion="Ca II", wl="8542.09", W=5.9, star="Sun", place="above"),
    dict(key="emulator", name="Emulator", url="/emulator/", ion="Ca II", wl="8662.14", W=4.6, star="Sun", place="above"),
    dict(key="projects", name="Projects", url="/projects/", ion="Fe I", wl="8688.62", W=1.6, star="Sun", place="below"),
    dict(key="about", name="About", url="/about/", ion="Mg I", wl="8736.02", W=1.4, star="Sun", place="above"),
]
STAR_NOTE = {"Sun": "the Sun", "Red giant": "a red giant"}


def f32(s):
    return np.frombuffer(base64.b64decode(s), dtype=np.float32).astype(np.float64)


def catmull_rom(F, u):
    """Flux at fractional pixel u, as in home.js: Catmull-Rom through the neighbouring pixels."""
    i = np.floor(u).astype(int)
    t = u - i
    g = lambda k: F[np.clip(k, 0, len(F) - 1)]
    p0, p1, p2, p3 = g(i - 1), g(i), g(i + 1), g(i + 2)
    return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t ** 2 + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3)


def main():
    d = json.loads(SRC.read_text())
    wl, mean = f32(d["wl"]), f32(d["mean"])
    V = f32(d["V"]).reshape(d["K"], d["n_pix"])
    cs = f32(d["coef_scale"])
    layers = [(f32(L["W"]).reshape(L["n_in"], L["n_out"]), f32(L["b"])) for L in d["layers"]]
    lo, hi = np.array(d["lo"]), np.array(d["hi"])
    residual, last = d.get("residual", False), len(layers) - 1
    wl_lo, wl_hi, dwl = wl[0], wl[-1], (wl[-1] - wl[0]) / (len(wl) - 1)
    assert np.allclose(np.diff(wl), dwl, atol=1e-3), "home.js assumes an evenly spaced wavelength grid"

    def emulate(theta):   # same maths as emulate() in assets/js/emulator.js
        h = (np.array(theta) - lo) / (hi - lo) - 0.5
        for i, (W, b) in enumerate(layers):
            s = h @ W + b
            if i == last:
                h = s
            elif residual and i > 0:   # skip connection: x + silu(x W + b)
                h = h + s / (1 + np.exp(-s))
            else:
                h = s / (1 + np.exp(-s))
        return mean + (h * cs) @ V

    bins = np.array_split(np.arange(len(wl)), N_POINTS)
    xs = [(wl[b].mean() - wl_lo) / (wl_hi - wl_lo) * 1000 for b in bins]

    def path(flux):
        pts = []
        for x, b in zip(xs, bins):
            f = flux[b].min() if flux[b].min() < 0.97 else flux[b].mean()
            y = (FLUX_TOP - f) / (FLUX_TOP - FLUX_BOT) * 200
            pts.append(f"{x:.1f} {y:.1f}")
        return "M" + "L".join(pts)

    def sign(v, nd):
        return ("+" if v >= 0 else "−") + f"{abs(v):.{nd}f}"

    presets = sorted(d["presets"], key=lambda p: p["name"] != d["start"])   # the start star first
    labels = d["labels"]
    ia = labels.index("ALPHA_FE") if "ALPHA_FE" in labels else labels.index(d["alpha"][0])   # [α/Fe], or the first α element
    stars, fluxes = [], []
    for p in presets:
        t = p["theta"]
        flux = emulate(t)
        fluxes.append(flux)
        meta = f"Teff {t[0]:.0f} K · log g {t[1]:.2f} · [Fe/H] {sign(t[2], 1)} · [α/Fe] {sign(t[ia], 1)}"
        stars.append({"name": p["name"], "meta": meta, "d": path(flux)})
    names = [s["name"] for s in stars]

    pages, dive_pages = [], []
    for pg in PAGES:
        si = names.index(pg["star"])
        F = fluxes[si]
        i = int(np.argmin(np.abs(wl - float(pg["wl"]))))
        j = i - 4 + int(np.argmin(F[i - 4:i + 5]))   # the line's core in this star
        c, core, W = float(wl[j]), float(F[j]), pg["W"]
        u = (c - W - wl_lo) / dwl + np.linspace(0, 2 * W / dwl, N_BANNER)
        f = catmull_rom(F, u)
        if core < 0.6:                                 # a strong line: continuum near the top, core near the bottom
            fT, fB = 1.02, core - 0.04
        else:                                          # a weak line: stretched to the same depth
            fT = float(f.max()) + 0.006
            fB = core - 0.25 * (fT - core)
        top = pg.get("top", 0.0)

        def banner(h, top):
            y = h * (top + (fT - f) / (fT - fB) * (1 - top))
            return "M" + "L".join(f"{k / (N_BANNER - 1) * 1000:.1f} {yy:.1f}" for k, yy in enumerate(y))

        pct = (float(pg["wl"]) - wl_lo) / (wl_hi - wl_lo) * 100
        common = {"key": pg["key"], "name": pg["name"], "label": pg.get("label", pg["name"]), "url": pg["url"],
                  "ion": pg["ion"], "wl": pg["wl"], "wl4": pg["wl"][:4], "pct": round(pct, 2), "place": pg["place"],
                  "readout": f"{c - W:.1f}–{c + W:.1f} Å · {STAR_NOTE.get(pg['star'], pg['star'])}"}
        pages.append({**common, "x": round(pct * 10, 1), "d": banner(BANNER_H, top), "dm": banner(BANNER_H_PHONE, PHONE_TOP)})
        dive_pages.append({**common, "c": round(c, 3), "W": W, "star": si, "fT": round(fT, 5), "fB": round(fB, 5), "top": top})

    dive = {"wl0": round(float(wl_lo), 4), "dwl": round(float(dwl), 6), "fluxTop": FLUX_TOP, "fluxBot": FLUX_BOT,
            "phoneTop": PHONE_TOP, "flux": [",".join(str(int(round(v * 10000))) for v in F) for F in fluxes],
            "pages": dive_pages}
    continuum_y = round((FLUX_TOP - 1.0) / (FLUX_TOP - FLUX_BOT) * 200, 1)

    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps({"continuum_y": continuum_y, "stars": stars, "pages": pages, "dive": dive},
                              ensure_ascii=False, separators=(",", ":")))
    print(f"wrote {OUT.relative_to(ROOT)}: {len(stars)} stars, {len(pages)} pages, {OUT.stat().st_size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
