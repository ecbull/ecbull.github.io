---
layout: line
line: research
title: Research
permalink: /research/
---

<article class="topic" id="cannon-project">
<p class="topic-num">01</p>
<div>
<h2>Maximising the Scientific Returns of Spectroscopic Surveys Using Machine Learning</h2>
<p>My current research uses data-driven models to extract stellar labels from high-resolution spectroscopic surveys, and applies them to low-resolution, low signal-to-noise spectra.</p>
<div class="topic-cols">
<div>
<h3>Goals</h3>
<ul>
    <li>Improve the precision of stellar parameters</li>
    <li>Measure chemical abundances</li>
    <li>Make better use of archival spectra</li>
    <li>Investigate the structure and formation history of the Milky Way</li>
</ul>
</div>
<div>
<h3>Data</h3>
<p>I am using AAOmega archival spectra, and AAOmega spectra taken for the S5 survey:</p>
<ul>
    <li>Focus on 1700D and 580V gratings</li>
    <li>Large samples of Globular Cluster, Dwarf Galaxy and Stellar Stream stars</li>
</ul>
<p>I am using labels from higher resolution southern hemisphere spectroscopic stellar surveys:</p>
<ul>
    <li>GALAH</li>
    <li>APOGEE</li>
</ul>
</div>
<div>
<h3>Methods</h3>
<p>I use the data-driven algorithm <i>The Cannon</i> to transfer information from well-characterised training labels from spectroscopic surveys to archival AAOmega spectra.</p>
</div>
</div>
</div>
</article>

<article class="topic" id="exoplanets">
<p class="topic-num">02</p>
<div>
<h2>Distinguishing the Chemical Abundances of Exoplanet Host Stars</h2>
<p>I use spectral synthesis to derive stellar parameters and chemical abundances for exoplanet hosting stars.</p>
<div class="topic-cols two">
<div>
<h3>Methods</h3>
<p>I synthesise stellar spectra using <code>MOOG</code> via <i>iSpec</i> to derive stellar parameters, and 9 chemical abundances for 103 exoplanet hosts.</p>
</div>
<div>
<h3>Results</h3>
<p>I replicate the known relationship between stellar host metallicity, and total mass of hosted planets. I find that stars that host at least one planet, but do not host any planets of mass less than 30 Earth masses have statistically different chemical signatures to those that do.</p>
</div>
</div>
<p class="topic-link"><a href="{{ '/publications/#exoplanet-paper' | relative_url }}">Read the paper →</a></p>
</div>
</article>

<article class="topic" id="tsne">
<p class="topic-num">03</p>
<div>
<h2>Extracting Milky Way Stellar Populations Using t-SNE</h2>
<p>I apply the statistical method t-SNE (t-distributed Stochastic Neighbour Embedding) and clustering algorithm OPTICS to GALAH+ DR3 chemical abundances to distinguish the Milky Way high-alpha disk, low-alpha disk, and the Galactic stellar halo. t-SNE finds populations in the Milky Way using only GALAH chemical abundances, that are kinematically consistent.</p>
<p class="topic-link"><a href="{{ '/publications/#tsne-proceeding' | relative_url }}">Read the proceedings →</a></p>
</div>
</article>

<article class="topic" id="pulsation">
<p class="topic-num">04</p>
<div>
<h2>Pulsation Modes of the Beta Cephei Star HD 111123</h2>
<p>Spectroscopic modelling of Beta Cephei type pulsator HD 111123 to determine pulsations modes and frequencies.</p>
</div>
</article>

<nav class="line-links" aria-label="More">
    <a href="{{ '/talks/' | relative_url }}"><span class="line-links-wl">Si I 8556</span>Talks &amp; workshops →</a>
    <a href="{{ '/projects/' | relative_url }}"><span class="line-links-wl">Fe I 8688</span>Other projects →</a>
</nav>
