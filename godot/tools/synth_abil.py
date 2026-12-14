import numpy as np
from synth_audio import *
def whistle():
    n = int(0.9 * SR); t = np.arange(n) / SR
    f = np.where(t < 0.35, 1900 + 900 * (t / 0.35), np.where(t < 0.45, 0, 2300 - 500 * ((t - 0.45) / 0.45)))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (f > 0) * np.minimum(1, t / 0.02) * 0.6
    x += hp_fast(rng.standard_normal(n), 3000) * 0.04 * (f > 0)
    return reverb(x, 0.4, 0.25)[:n] * 0.8
def firecracker():
    n = int(2.0 * SR); out = np.zeros(n)
    for k in range(9):
        i = int((0.04 + k * rng.uniform(0.05, 0.14) + k * 0.05) * SR); L = 2500
        if i + L >= n: break
        tt = np.arange(L) / SR
        out[i:i + L] += hp_fast(rng.standard_normal(L), 1200) * np.exp(-tt / 0.008) * rng.uniform(0.6, 1.0)
    out = reverb(out, 0.5, 0.35)[:n]
    return out / np.max(np.abs(out)) * 0.9
def thup():
    n = int(0.4 * SR); t = np.arange(n) / SR
    x = lp_fast(rng.standard_normal(n), 900) * np.exp(-t / 0.02) + np.sin(2 * np.pi * 140 * t) * np.exp(-t / 0.03) * 0.6
    return x / np.max(np.abs(x)) * 0.6
wav_to_ogg(whistle(), OUT + "/sfx/whistle.ogg"); wav_to_ogg(firecracker(), OUT + "/sfx/firecracker.ogg"); wav_to_ogg(thup(), OUT + "/sfx/sleeper.ogg"); print("ok")
