"""Prepare Gemini outfit sheets (front | side facing right | back on magenta) for the Godot game.
Output per key: assets/outfits/<key>.png  (3 panels side by side, 512x1024 each, RGBA, colours bled into the background)
                assets/outfits/<key>.json (per panel: feet row, neck row, centre x; arm angle measured on the front)"""
import sys, json, glob, os
import numpy as np, cv2
SRC, DST = sys.argv[1], sys.argv[2]
PW, PH = 512, 1024
for f in sorted(glob.glob(os.path.join(SRC, '*.jpg'))):
    key = os.path.basename(f)[:-4]
    im = cv2.imread(f)[:, :, ::-1].astype(np.int32)  # RGB
    H, W, _ = im.shape
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    mag = np.minimum(r, b) - g
    alpha = np.clip(255 - (mag - 60) * 2.2, 0, 255).astype(np.uint8)
    alpha[mag <= 60] = 255
    # despill magenta on the edge
    spill = np.clip(np.minimum(mag, (r + b) // 2 - g), 0, None) * 0.85
    rgb = im.copy(); rgb[..., 0] -= (spill * .5).astype(np.int32); rgb[..., 2] -= (spill * .5).astype(np.int32)
    rgb = np.clip(rgb, 0, 255).astype(np.uint8)
    a = cv2.morphologyEx(alpha, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    pw = W // 3; panels = []; boxes = []
    for v in range(3):
        sub = a[:, v * pw:(v + 1) * pw]
        ys, xs = np.where(sub > 128)
        boxes.append((ys.min(), ys.max(), xs.min() + v * pw, xs.max() + v * pw))
    figH = max(bo - t for t, bo, _, _ in boxes)
    figW = max(rr - l for _, _, l, rr in boxes)
    k = min((PH * .92) / figH, (PW * .97) / figW)
    out = np.zeros((PH, PW * 3, 4), np.uint8); meta = {'panels': []}
    for v, (t, bo, l, rr) in enumerate(boxes):
        crop_rgb = rgb[t:bo + 1, l:rr + 1]; crop_a = a[t:bo + 1, l:rr + 1]
        w2, h2 = int(round((rr - l + 1) * k)), int(round((bo - t + 1) * k))
        cr = cv2.resize(crop_rgb, (w2, h2), interpolation=cv2.INTER_AREA); ca = cv2.resize(crop_a, (w2, h2), interpolation=cv2.INTER_AREA)
        dx = v * PW + (PW - w2) // 2; dy = int(PH * .96) - h2
        out[dy:dy + h2, dx:dx + w2, :3] = cr; out[dy:dy + h2, dx:dx + w2, 3] = ca
        pa = out[:, v * PW:(v + 1) * PW, 3]
        ys, xs = np.where(pa > 100); top, bot = int(ys.min()), int(ys.max())
        mid = (ys > top + (bot - top) * .35) & (ys < top + (bot - top) * .8); cx = float(xs[mid].mean())
        # neck: narrowest row in the band 78-90% of the height above the feet
        best, neck = 1e9, None
        for y in range(int(bot - (bot - top) * .90), int(bot - (bot - top) * .78)):
            row = np.where(pa[y] > 100)[0]
            if len(row) == 0: continue
            # width of the run containing the centre
            c = int(cx); 
            if pa[y, c] <= 100: continue
            L = c; R = c
            while L > 0 and pa[y, L - 1] > 100: L -= 1
            while R < PW - 1 and pa[y, R + 1] > 100: R += 1
            if R - L < best: best, neck = R - L, y
        # body half-width per row (arms excluded): torso band = run through the centre, legs band = outer extents
        hw = []
        for y in range(PH):
            row = pa[y] > 110
            if not row.any(): hw.append(0); continue
            runs = []; on = False
            for x in range(PW):
                if row[x] and not on: s0 = x; on = True
                if (not row[x]) and on: runs.append((s0, x - 1)); on = False
            if on: runs.append((s0, PW - 1))
            fr = (bot - y) / max(1, (bot - top))
            c = int(cx)
            if fr > 0.47:
                run = next((r for r in runs if r[0] <= c <= r[1]), None)
                if run is None:  # gap at the centre (between the legs high up) -> nearest two runs
                    near = sorted(runs, key=lambda r: min(abs(r[0] - c), abs(r[1] - c)))[:2]
                    run = (min(r[0] for r in near), max(r[1] for r in near))
                hw.append(int(max(c - run[0], run[1] - c)))
            else:
                near = sorted(runs, key=lambda r: min(abs(r[0] - c), abs(r[1] - c)))[:2]
                hw.append(int(max(c - min(r[0] for r in near), max(r[1] for r in near) - c)))
        meta['panels'].append({'top': top, 'bot': bot, 'cx': cx, 'neck': neck, 'neckW': best, 'hw': hw})
    # arm angle on the front: outer run centres at a few heights below the shoulders
    p0 = meta['panels'][0]; pa = out[:, :PW, 3]; Hf = p0['bot'] - p0['neck']
    angs = []
    for fy in (.62, .55, .48):   # fraction of (feet->neck) height
        y = int(p0['bot'] - Hf * fy); row = pa[y] > 128
        runs = []; on = False
        for x in range(PW):
            if row[x] and not on: s = x; on = True
            if not row[x] and on: runs.append((s, x - 1)); on = False
        if len(runs) >= 3:
            ax = ((runs[-1][0] + runs[-1][1]) / 2 - (runs[0][0] + runs[0][1]) / 2) / 2
            angs.append((ax, fy))
    meta['armSpan'] = angs
    yk = int(p0['bot'] - (p0['bot'] - p0['top']) * .3); row = np.where(out[yk, :PW, 3] > 200)[0]
    meta['pants'] = [float(v) / 255 for v in np.median(out[yk, row, :3].reshape(-1, 3), 0)] if len(row) else [0.2, 0.2, 0.2]
    # skin tone: the neck on the front panel
    nk = p0['neck']; cxi = int(p0['cx'])
    patch = out[nk + 2:nk + 10, cxi - 5:cxi + 5, :3].reshape(-1, 3).astype(float)
    meta['skin'] = [float(v) / 255 for v in np.median(patch, 0)]
    # bleed colours outward so mip-mapping never pulls in black/magenta
    # every non-solid pixel takes the colour of the nearest solid pixel (no magenta or black can ever be sampled)
    solid = (out[..., 3] > 235).astype(np.uint8)
    _, labels = cv2.distanceTransformWithLabels(1 - solid, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.where(solid > 0)
    lut = np.zeros((labels.max() + 1, 3), np.uint8)
    lut[labels[ys, xs]] = out[ys, xs, :3]
    rgbp = lut[labels]
    out[..., :3] = rgbp
    cv2.imwrite(os.path.join(DST, key + '.png'), out[:, :, [2, 1, 0, 3]])
    json.dump(meta, open(os.path.join(DST, key + '.json'), 'w'))
    print(key, [(p['bot'] - p['neck']) / (p['bot'] - p['top']) for p in meta['panels']], [round(a[0]) for a in angs])
