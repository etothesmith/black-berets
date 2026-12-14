# Remove painted hands from the thigh band of each outfit sheet (they project onto the 3D trousers).
import cv2, json, numpy as np, sys, os
src, dst = sys.argv[1], sys.argv[2]
for f in sorted(os.listdir(src)):
    if not f.endswith('.png') or f.endswith('_eye.png'): continue
    k = f[:-4]
    if not os.path.exists(os.path.join(src, k + '.json')): continue
    meta = json.load(open(os.path.join(src, k + '.json')))
    im = cv2.imread(os.path.join(src, f), cv2.IMREAD_UNCHANGED)
    H, W = im.shape[:2]
    bgr = im[:, :, :3].astype(np.int16)
    sk = np.array(meta.get('skin', [0.35, 0.2, 0.14]))[::-1] * 255
    hsv = cv2.cvtColor(im[:, :, :3], cv2.COLOR_BGR2HSV)
    mask = np.zeros((H, W), np.uint8)
    pw = W // len(meta['panels'])
    for i, p in enumerate(meta['panels']):
        top, bot = p['top'], p['bot']; h = bot - top
        y0, y1 = int(top + h * 0.44), int(top + h * 0.68)
        x0, x1 = i * pw, (i + 1) * pw
        hh = hsv[y0:y1, x0:x1]
        skinlike = ((hh[..., 0] <= 14) | (hh[..., 0] >= 172)) & (hh[..., 1] >= 115) & (hh[..., 2] >= 28)
        m = skinlike.astype(np.uint8) * 255
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
        nl, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
        keep = np.zeros_like(m)
        for j in range(1, nl):
            x, y, w, hgt, a = st[j]
            # hands are compact blobs; jackets and coats are large regions
            if 120 <= a <= 7000 and w <= 110 and hgt <= 160: keep[lab == j] = 255
        mask[y0:y1, x0:x1] = keep
    mask = cv2.dilate(mask, np.ones((7, 7), np.uint8))
    if im.shape[2] == 4: mask[im[:, :, 3] < 128] = 0
    n = int((mask > 0).sum())
    out = im.copy()
    base = np.ascontiguousarray(im[:, :, :3]).copy()
    # transparent padding -> trouser colour, so the fill never pulls in background
    if im.shape[2] == 4:
        pc = (np.array(meta.get('pants', [0.25, 0.23, 0.18]))[::-1] * 255).astype(np.uint8)
        base[im[:, :, 3] < 128] = pc
    out[:, :, :3] = cv2.inpaint(base, mask, 9, cv2.INPAINT_TELEA)
    if im.shape[2] == 4: out[:, :, :3][im[:, :, 3] < 128] = im[:, :, :3][im[:, :, 3] < 128]
    cv2.imwrite(os.path.join(dst, f), out)
    print(k, n)
