import numpy as np
from synth_audio import *
def bark():
    n = int(0.9 * SR); out = np.zeros(n)
    for k, t0 in enumerate([0.0, 0.32]):
        L = int(0.18 * SR); t = np.arange(L) / SR
        f0 = 380 + 160 * np.exp(-t / 0.04)
        ph = 2 * np.pi * np.cumsum(f0) / SR
        voice = sum(np.sin(ph * h) / h for h in range(1, 9))
        noise = hp_fast(rng.standard_normal(L), 700) * 0.5
        e = np.minimum(1, t / 0.008) * np.exp(-t / 0.06)
        x = (voice * 0.8 + noise) * e
        x = lp_fast(x, 2600)
        i = int(t0 * SR); out[i:i + L] += x * (1.0 if k == 0 else 0.85)
    out = reverb(out, 0.3, 0.2)[:n]
    return out / np.max(np.abs(out)) * 0.9
def train(secs=9.0):
    n = int(secs * SR); t = np.arange(n) / SR
    env_ = np.clip(np.minimum(t / 2.5, (secs - t) / 2.5), 0, 1) ** 1.5
    rumble = lp_fast(rng.standard_normal(n), 140) * 2.2
    clack = np.zeros(n)
    for k in range(int(secs * 4.2)):
        i = int((k / 4.2 + rng.uniform(-0.01, 0.01)) * SR)
        L = 1600
        if i + L < n:
            tt = np.arange(L) / SR
            clack[i:i + L] += hp_fast(rng.standard_normal(L), 900) * np.exp(-tt / 0.012) * (1.0 if k % 2 else 0.7)
    screech = np.sin(2 * np.pi * (2400 + 60 * np.sin(2 * np.pi * 0.7 * t)) * t) * 0.03 * env_
    x = (rumble + clack * 0.8 + screech) * env_
    return x / np.max(np.abs(x)) * 0.9
def fuse():
    n = int(2.0 * SR); t = np.arange(n) / SR
    x = hp_fast(rng.standard_normal(n), 3000) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t)) * 0.5
    fade = int(0.2 * SR); r = np.linspace(0, 1, fade); x[:fade] = x[:fade] * r + x[-fade:] * (1 - r); x = x[:-fade]
    return x
wav_to_ogg(bark(), OUT + "/sfx/dog_bark.ogg"); wav_to_ogg(train(), OUT + "/sfx/train_pass.ogg"); wav_to_ogg(fuse(), OUT + "/sfx/fuse_hiss.ogg")
print("ok")
