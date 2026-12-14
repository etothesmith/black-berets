import numpy as np
from synth_audio import *
def rain(secs=30):
    n = int(secs * SR); t = np.arange(n) / SR
    bed = hp_fast(lp_fast(rng.standard_normal(n), 6000), 400) * 0.35
    bedR = hp_fast(lp_fast(rng.standard_normal(n), 6000), 400) * 0.35
    drops = np.zeros(n)
    for _ in range(int(secs * 90)):
        i = rng.integers(0, n - 2000); L = rng.integers(200, 1400)
        tt = np.arange(L) / SR
        drops[i:i + L] += np.sin(2 * np.pi * rng.uniform(1500, 5000) * tt) * np.exp(-tt / rng.uniform(0.002, 0.01)) * rng.uniform(0.05, 0.25)
    gutter = lp_fast(rng.standard_normal(n), 500) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * t)) * 0.25
    L_ = bed + drops * 0.7 + gutter; R_ = bedR + np.roll(drops, 900) * 0.7 + gutter
    x = np.stack([L_, R_], 1)
    fade = int(2 * SR); r = np.linspace(0, 1, fade)[:, None]
    x[:fade] = x[:fade] * r + x[-fade:] * (1 - r); x = x[:-fade]
    return x / np.max(np.abs(x)) * 0.6
wav_to_ogg(rain(), OUT + "/sfx/amb_rain.ogg", q=2); print("ok")
