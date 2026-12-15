---
layout: line
line: projects
title: Projects
permalink: /projects/
---

<article class="topic" id="remus">
<p class="topic-num">01</p>
<div>
<h2>ReMUS</h2>
<p>ReMUS is an echelle reduction program built to reduce echelle spectra taken from the Macquarie Unversity Teaching and Learning spectrograph. While it is build for this spectrograph, it in theory should be able to be configured for many one-shot echelle spectrographs (assuming the grating angle and echelle groove density are known).</p>
<p>ReMUS currently does order tracing, time-based interpolated wavelength calibration, and an attempt at cosmic ray removal.</p>
<p>Future features planned include:</p>
<ul>
    <li>Flat-fielding, with white light calibrations</li>
    <li>Order merging (See <a href="#deianira">Deianira</a>)</li>
</ul>
<p class="topic-link"><a href="https://github.com/iBexal/ReMUS">Check ReMUS out here! ↗</a></p>
</div>
</article>

<article class="topic" id="deianira">
<p class="topic-num">02</p>
<div>
<h2>Deianira</h2>
<p>Deianira is a reduction pipeline built for the HERCULES spectrograph, at the UC Mount John Observatory. It replaces the "post-reduction" phase of MEGARA, the full reduction pipeline for HERCULES.</p>
<p>Deianira takes wavelength calibrated orders and does an attempt at flat fielding, and merges each spectral order. It also does continuum fitting, radial velocity corrections, and interpolates spectra onto a shared wavelength vector.</p>
<p class="topic-link"><a href="https://github.com/qai11/Deianira">Check it out here! ↗</a></p>
</div>
</article>

<article class="topic" id="emulator">
<p class="topic-num">03</p>
<div>
<h2>Spectrum Emulator</h2>
<p>An interactive version of the neural-network emulator I use to fit AAOmega spectra. It stands in for the spectral synthesis code Korg: change the stellar labels and watch the spectrum, its principal components and the network's outputs respond, live in your browser.</p>
<p class="topic-link"><a href="{{ '/emulator/' | relative_url }}">Try the emulator here →</a></p>
</div>
</article>
