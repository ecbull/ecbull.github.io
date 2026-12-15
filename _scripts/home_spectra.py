"""Precompute the homepage spectra from the browser emulator.

Runs the red-arm network in assets/data/emulator_red.json for each of its example stars and writes
_data/home_spectra.json: one SVG path per star (viewBox 0 0 1000 200) plus a label line.
The homepage inlines these, so it never has to download the 1.6 MB emulator.

Re-run after rebuilding the emulator:  python3 _scripts/home_spectra.py
(Jekyll skips folders that start with an underscore, so this script is not published.)
"""
import base64
import json
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "data" / "emulator_red.json"
OUT = ROOT / "_data" / "home_spectra.json"

N_POINTS = 480            # points per path; the minimum in each bin is kept so line cores stay deep
WL_LO, WL_HI = 8440.0, 8784.77
FLUX_TOP, FLUX_BOT = 1.08, 0.28   # flux at the top and bottom of the viewBox
CA_LINES = [8498.02, 8542.09, 8662.14]


def f32(s):
    return np.frombuffer(base64.b64decode(s), dtype=np.float32).astype(np.float64)


def main():
    d = json.loads(SRC.read_text())
    wl, mean = f32(d["wl"]), f32(d["mean"])
    V = f32(d["V"]).reshape(d["K"], d["n_pix"])
    cs = f32(d["coef_scale"])
    layers = [(f32(L["W"]).reshape(L["n_in"], L["n_out"]), f32(L["b"])) for L in d["layers"]]
    lo, hi = np.array(d["lo"]), np.array(d["hi"])
    residual, last = d.get("residual", False), len(layers) - 1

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
    xs = [(wl[b].mean() - WL_LO) / (WL_HI - WL_LO) * 1000 for b in bins]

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
    stars = []
    for p in presets:
        t = p["theta"]
        meta = f"Teff {t[0]:.0f} K · log g {t[1]:.2f} · [Fe/H] {sign(t[2], 1)} · [α/Fe] {sign(t[ia], 1)}"
        stars.append({"name": p["name"], "meta": meta, "d": path(emulate(t))})

    lines = [{"wl": w, "x": round((w - WL_LO) / (WL_HI - WL_LO) * 1000, 1),
              "pct": round((w - WL_LO) / (WL_HI - WL_LO) * 100, 2)} for w in CA_LINES]
    continuum_y = round((FLUX_TOP - 1.0) / (FLUX_TOP - FLUX_BOT) * 200, 1)

    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps({"continuum_y": continuum_y, "lines": lines, "stars": stars},
                              ensure_ascii=False, separators=(",", ":")))
    print(f"wrote {OUT.relative_to(ROOT)}: {len(stars)} stars, {OUT.stat().st_size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
