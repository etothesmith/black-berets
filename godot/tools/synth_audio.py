"""Original score + custom SFX for Black Berets, synthesized from scratch (no samples).
Score: 1969 LA funk/soul noir. D minor, 92 BPM. Stealth bed + alarm version with the same groove."""
import numpy as np, subprocess, os
SR = 44100
OUT = "/home/claude/bb2/assets"
rng = np.random.default_rng(7)

def wav_to_ogg(x, path, q=4):
    x = np.clip(x, -1, 1)
    if x.ndim == 1: x = np.stack([x, x], 1)
    pcm = (x * 32767).astype(np.int16).tobytes()
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-",
                    "-c:a", "libvorbis", "-q:a", str(q), path], input=pcm, check=True)

def env(n, a=0.003, d=0.2, s=0.0, r=0.05, hold=None):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-5)) * (s + (1 - s) * np.exp(-t / max(d, 1e-5)))
    if hold is not None:
        rel = t > hold; e[rel] *= np.exp(-(t[rel] - hold) / r)
    return e

def lp(x, cut):  # one-pole lowpass, cut in Hz (scalar or array)
    a = np.exp(-2 * np.pi * np.asarray(cut) / SR) * np.ones(len(x))
    y = np.empty_like(x); z = 0.0
    for i in range(len(x)):
        z = (1 - a[i]) * x[i] + a[i] * z; y[i] = z
    return y

def lp_fast(x, cut):
    # vectorised biquad-free approximation via FFT brickwall-ish rolloff
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / np.sqrt(1 + (f / cut) ** 4)
    return np.fft.irfft(X, len(x))

def hp_fast(x, cut):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= (f / cut) ** 2 / np.sqrt(1 + (f / cut) ** 4)
    return np.fft.irfft(X, len(x))

def reverb(x, size=0.35, mix=0.25):
    n = int(SR * 2.2); t = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-t / size)
    ir = lp_fast(ir, 5000); ir /= np.sqrt(np.sum(ir ** 2))
    out = np.zeros(len(x) + n)
    X = np.fft.rfft(np.concatenate([x, np.zeros(n)])); I = np.fft.rfft(np.concatenate([ir, np.zeros(len(x))]))
    wet = np.fft.irfft(X * I, len(x) + n)
    out[:len(x)] += x * (1 - mix); out += wet * mix
    return out

def note(m): return 440.0 * 2 ** ((m - 69) / 12)

# ---------------- instruments ----------------
def kick(n=int(0.35 * SR)):
    t = np.arange(n) / SR
    f = 48 + 90 * np.exp(-t / 0.03)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t / 0.16) * 0.95 + rng.standard_normal(n) * np.exp(-t / 0.004) * 0.15

def snare(n=int(0.3 * SR), rim=False):
    t = np.arange(n) / SR
    if rim:
        return (np.sin(2 * np.pi * 1700 * t) * 0.5 + hp_fast(rng.standard_normal(n), 2500) * 0.6) * np.exp(-t / 0.018)
    body = np.sin(2 * np.pi * 185 * t) * np.exp(-t / 0.05) * 0.5
    noise = hp_fast(rng.standard_normal(n), 1800) * np.exp(-t / 0.09) * 0.55
    return body + noise

def hat(open_=False):
    n = int((0.25 if open_ else 0.06) * SR); t = np.arange(n) / SR
    x = hp_fast(rng.standard_normal(n), 7000)
    return x * np.exp(-t / (0.09 if open_ else 0.018)) * 0.11

def bass(m, dur):
    n = int(dur * SR); t = np.arange(n) / SR; f = note(m)
    x = np.sin(2 * np.pi * f * t) + 0.45 * np.sin(4 * np.pi * f * t + 0.3) + 0.18 * np.sign(np.sin(2 * np.pi * f * t))
    e = env(n, 0.004, 0.25, 0.55, 0.04, hold=dur * 0.82)
    return lp_fast(x * e, 900) * 0.55

def rhodes(ms, dur, vel=0.5):
    n = int(dur * SR); t = np.arange(n) / SR; out = np.zeros(n)
    for m in ms:
        f = note(m)
        mod = np.sin(2 * np.pi * f * 1.0 * t) * 1.6 * np.exp(-t / 0.25)
        out += np.sin(2 * np.pi * f * t + mod) * (1 + 0.3 * np.sin(2 * np.pi * 5.2 * t))  # tremolo
    return out * env(n, 0.002, 1.1, 0.25, 0.15, hold=dur * 0.9) * vel / len(ms)

def wah_guitar(m, dur, sweep_up=True):
    n = int(dur * SR); t = np.arange(n) / SR; f = note(m)
    x = np.zeros(n)
    for k in range(1, 9): x += np.sin(2 * np.pi * f * k * t + k) / k
    x *= env(n, 0.002, 0.08, 0.0)
    # wah: moving bandpass via short-time filtering
    cut = 500 + 1800 * (t / dur if sweep_up else 1 - t / dur)
    return lp(x, cut) * 0.5

def brass(ms, dur):
    n = int(dur * SR); t = np.arange(n) / SR; out = np.zeros(n)
    for m in ms:
        f = note(m)
        saw = 2 * ((f * t) % 1) - 1
        out += saw
    out *= env(n, 0.02, 0.2, 0.6, 0.05, hold=dur * 0.7)
    return lp_fast(out / len(ms), 2600) * 0.35

def place(buf, x, at):
    i = int(at * SR); j = min(len(buf), i + len(x))
    if i < len(buf): buf[i:j] += x[:j - i]

# ---------------- score ----------------
BPM = 92; BEAT = 60 / BPM; BAR = BEAT * 4
# Dm7 | Gm7 | Bbmaj7 | A7(#9)  — two times, then Dm7 | Ebmaj7 | Dm7 | A7
PROG = [[62, 65, 69, 72], [55, 58, 62, 65], [58, 62, 65, 69], [57, 61, 64, 67, 72]] * 2 + \
       [[62, 65, 69, 72], [63, 67, 70, 74], [62, 65, 69, 72], [57, 61, 64, 67, 72]]
ROOT = [38, 43, 46, 45] * 2 + [38, 39, 38, 45]
SWING = 0.58

def groove(alarm=False, bars=24):
    L = int(bars * BAR * SR) + SR * 3
    drums = np.zeros(L); bs = np.zeros(L); keys = np.zeros(L); gtr = np.zeros(L); hn = np.zeros(L)
    for b in range(bars):
        t0 = b * BAR; ch = PROG[b % len(PROG)]; r = ROOT[b % len(ROOT)]
        intro = b < 2 and not alarm
        # drums: kick on 1, the "and" of 2, 3; snare (rim in stealth) on 2 and 4; swung 16th hats
        if not intro:
            for k in ([0, 1.5, 2, 3.75] if alarm else [0, 1.75, 2.5]):
                place(drums, kick() * (0.9 if k == 0 else 0.7), t0 + k * BEAT)
            for k in (1, 3):
                place(drums, snare(rim=not alarm) * (0.9 if alarm else 0.7), t0 + k * BEAT)
        for s in range(8):
            off = (s // 2) * BEAT + (0 if s % 2 == 0 else BEAT * SWING)
            v = 0.9 if s % 2 == 0 else 0.55
            place(drums, hat(open_=(s == 7 and b % 2 == 1)) * v * (1.2 if alarm else 0.8), t0 + off)
        if alarm:
            for s in range(16): place(drums, hat() * 0.35, t0 + s * BEAT / 4)
        # bass: syncopated walking line
        line = [(0, r, 0.5), (0.75, r + 12, 0.2), (1.5, r, 0.4), (2.5, r + 7, 0.3), (3, r + 10, 0.3), (3.5, r + 12, 0.4)]
        if not intro or b == 1:
            for at, m, d in line:
                place(bs, bass(m, d * BEAT * 1.6), t0 + at * BEAT)
        # electric piano: off-beat stabs
        for at in ([0, 1.5, 2.75] if not alarm else [0, 0.75, 1.5, 2.5, 3.25]):
            place(keys, rhodes(ch, BEAT * (1.2 if at == 0 else 0.6), 0.55 if at == 0 else 0.35), t0 + at * BEAT)
        # wah chops on the backbeat every other bar
        if (b % 2 == 1 and b > 3) or alarm:
            for at in (1.75, 3.75):
                place(gtr, wah_guitar(ch[0] + 12, BEAT * 0.45, sweep_up=at < 3), t0 + at * BEAT)
        if alarm and b % 4 == 3:
            place(hn, brass([ch[0] + 12, ch[1] + 12, ch[2] + 12], BEAT * 0.9), t0 + 2 * BEAT)
            place(hn, brass([ch[0] + 12, ch[1] + 12, ch[2] + 12], BEAT * 1.5), t0 + 3 * BEAT)
    mixL = drums * 0.8 + bs * 0.9 + keys * 0.75 + gtr * 0.55 + hn * 0.7
    mixR = drums * 0.8 + bs * 0.9 + keys * 0.6 + gtr * 0.8 + hn * 0.7
    wetL = reverb(keys * 0.6 + gtr * 0.4, 0.5, 1.0)[:L]; wetR = reverb(keys * 0.6 + gtr * 0.4, 0.55, 1.0)[:L]
    out = np.stack([mixL + wetL * 0.25, mixR + wetR * 0.25], 1)
    # fold the tail back into the start so it loops seamlessly
    n = int(bars * BAR * SR); tail = out[n:]; out = out[:n].copy(); out[:len(tail)] += tail
    out /= np.max(np.abs(out)) * 1.15
    return out

# ---------------- sfx ----------------
def gunshot(kind="pistol"):
    n = int(1.4 * SR); t = np.arange(n) / SR
    crack = hp_fast(rng.standard_normal(n), 900) * np.exp(-t / (0.012 if kind == "pistol" else 0.02))
    thump = np.sin(2 * np.pi * (70 + 120 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.07)
    body = lp_fast(rng.standard_normal(n), 2200) * np.exp(-t / 0.06)
    x = crack * 1.2 + thump * 0.9 + body * 0.8
    x = reverb(x, 0.45, 0.35)[:n]
    return x / np.max(np.abs(x)) * 0.95

def flashbang():
    n = int(4.0 * SR); t = np.arange(n) / SR
    x = gunshot("shotgun"); x = np.pad(x, (0, n - len(x)))
    boom = lp_fast(rng.standard_normal(n), 300) * np.exp(-t / 0.35) * 1.5
    ring = np.sin(2 * np.pi * 3600 * t) * np.minimum(1, t / 0.15) * np.exp(-t / 1.4) * 0.22
    y = x + boom + ring
    return y / np.max(np.abs(y)) * 0.95

def breach():
    n = int(1.6 * SR); t = np.arange(n) / SR
    x = gunshot("shotgun") * 0.6
    x = np.pad(x, (0, max(0, n - len(x))))[:n]
    splinter = hp_fast(rng.standard_normal(n), 1500) * (np.exp(-t / 0.08) + 0.3 * np.exp(-((t - 0.12) / 0.05) ** 2))
    boom = lp_fast(rng.standard_normal(n), 180) * np.exp(-t / 0.25) * 2.0
    y = x + splinter * 0.5 + boom
    return reverb(y / np.max(np.abs(y)), 0.4, 0.3)[:n] * 0.95

def alarm_bell():
    n = int(2.0 * SR); t = np.arange(n) / SR
    strike = (np.sin(2 * np.pi * 25 * t) > 0).astype(float)  # 25 Hz hammer
    tone = sum(np.sin(2 * np.pi * f * t) * a for f, a in ((880, 1), (2420, 0.5), (4650, 0.25)))
    x = tone * (0.55 + 0.45 * strike)
    return x / np.max(np.abs(x)) * 0.6

def zip_tie():
    n = int(0.45 * SR); t = np.arange(n) / SR
    teeth = (np.sin(2 * np.pi * (40 + 70 * t / 0.45) * t * 6) > 0.6).astype(float)
    x = hp_fast(rng.standard_normal(n), 2500) * teeth * env(n, 0.01, 0.5)
    return x / np.max(np.abs(x)) * 0.7

def city_ambience(secs=40):
    n = int(secs * SR); t = np.arange(n) / SR
    brown = np.cumsum(rng.standard_normal(n)); brown -= lp_fast(brown, 2); brown /= np.max(np.abs(brown))
    hum = lp_fast(brown, 250) * 0.6
    cars = np.zeros(n)
    for _ in range(7):
        c = rng.uniform(0, secs); w = rng.uniform(1.5, 3.5)
        e = np.exp(-((t - c) / w) ** 2)
        cars += lp_fast(rng.standard_normal(n), 900) * e * 0.35
    # a distant siren wail once, far away
    c = secs * 0.6; e = np.exp(-((t - c) / 4.5) ** 2)
    f = 700 + 280 * np.sin(2 * np.pi * 0.35 * t)
    siren = np.sin(2 * np.pi * np.cumsum(f) / SR) * e * 0.06
    x = hum + cars + siren
    # loop seam: crossfade the ends
    fade = int(2 * SR); r = np.linspace(0, 1, fade)
    x[:fade] = x[:fade] * r + x[-fade:] * (1 - r); x = x[:-fade]
    return x / np.max(np.abs(x)) * 0.5

if __name__ == "__main__":
    os.makedirs(OUT + "/music", exist_ok=True); os.makedirs(OUT + "/sfx", exist_ok=True)
    wav_to_ogg(groove(False), OUT + "/music/score_stealth.ogg")
    wav_to_ogg(groove(True), OUT + "/music/score_alarm.ogg")
    wav_to_ogg(gunshot("pistol"), OUT + "/sfx/gun_pistol.ogg")
    wav_to_ogg(gunshot("shotgun"), OUT + "/sfx/gun_shotgun.ogg")
    wav_to_ogg(flashbang(), OUT + "/sfx/flashbang.ogg")
    wav_to_ogg(breach(), OUT + "/sfx/breach.ogg")
    wav_to_ogg(alarm_bell(), OUT + "/sfx/alarm_bell.ogg")
    wav_to_ogg(zip_tie(), OUT + "/sfx/zip_tie.ogg")
    wav_to_ogg(city_ambience(), OUT + "/sfx/amb_city.ogg", q=2)
    print("done")
