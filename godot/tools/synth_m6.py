import numpy as np, subprocess, sys
SR = 44100
rng = np.random.default_rng(6)
def lp(x, a):  # one-pole low-pass
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)): acc += a * (x[i] - acc); y[i] = acc
    return y
def save(name, x):
    x = x / (np.abs(x).max() + 1e-9) * 0.9
    raw = (x * 32767).astype(np.int16).tobytes()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '4', f'/home/claude/bb2/assets/sfx/{name}.ogg'], input=raw, check=True)
# splash: a burst of filtered noise plus bubbling
n = int(SR * 0.9); t = np.arange(n) / SR
noise = rng.standard_normal(n)
env = np.exp(-t * 7) * (1 - np.exp(-t * 300))
spl = lp(noise, 0.35) * env
bub = sum(np.sin(2 * np.pi * f * t * (1 + 0.4 * t)) * np.exp(-((t - d) * 30) ** 2) * 0.3 for f, d in [(520, 0.15), (700, 0.22), (430, 0.31), (880, 0.36)])
save('splash', spl + bub)
# water blast: low thump, rumble, then falling spray
n = int(SR * 4.0); t = np.arange(n) / SR
thump = np.sin(2 * np.pi * 42 * t * (1 - 0.3 * t)) * np.exp(-t * 2.2)
rumble = lp(rng.standard_normal(n), 0.02) * np.exp(-t * 0.9) * 6
spray = lp(rng.standard_normal(n), 0.4) * np.clip((t - 0.8) * 2, 0, 1) * np.exp(-(t - 0.8).clip(0) * 1.2) * 0.4
save('water_blast', thump * 1.2 + rumble + spray)
# thunder: crack, then long rolling low noise
n = int(SR * 5.0); t = np.arange(n) / SR
crack = lp(rng.standard_normal(n), 0.5) * np.exp(-t * 18) * 0.7
roll = lp(lp(rng.standard_normal(n), 0.01), 0.05) * 40 * np.exp(-t * 0.7) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.9 * t) ** 2)
save('thunder', crack + roll)
print('ok')
