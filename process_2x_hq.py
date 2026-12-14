#!/usr/bin/env python3
"""process_2x_hq.py — معالجة صور -2x بجودة عالية (WebP + حدة ذكية + ألوان صحيحة)."""
import os, sys, json
from pathlib import Path

try:
    import cv2, numpy as np
    from PIL import Image, ImageFilter
except ImportError as e:
    print(f"❌ {e}\nثبّت: sudo pacman -S python-opencv python-pillow python-numpy")
    sys.exit(1)

NAMES = ["victor-vc8045ii", "lwdqgs-apr3005", "analog-scope", "tp1305ec", "victor-88a"]
MAX_SIDE = 2400   # لا نصغّر تحت هذا الحد — WebP يحافظ على الجودة بحجم معقول
WORK_MAX = 3000   # حد عمل GrabCut (فقط للصور الضخمة جداً)

def find_2x(name):
    for ext in (".jpg", ".jpeg", ".png", ".webp"):
        for folder in [Path("img"), Path.home()/"Downloads", Path.home()/"Pictures", Path.home()/"Desktop"]:
            if not folder.exists(): continue
            p = folder / f"{name}-2x{ext}"
            if p.exists(): return p
    return None

def sharpen_luminance_only(rgb_u8, radius=1.2, percent=70, threshold=2):
    """حدة على قناة L فقط (LAB) — لا تغيّر الألوان إطلاقاً."""
    lab = cv2.cvtColor(rgb_u8, cv2.COLOR_RGB2LAB)
    L = lab[..., 0]
    L_pil = Image.fromarray(L)
    L_sharp = np.array(L_pil.filter(ImageFilter.UnsharpMask(radius=radius, percent=percent, threshold=threshold)))
    lab[..., 0] = L_sharp
    return cv2.cvtColor(lab, cv2.COLOR_LAB2RGB)

def process_hq(src, dst):
    pil = Image.open(src).convert("RGB")
    orig_w, orig_h = pil.size
    img = np.array(pil)  # RGB

    # عمل GrabCut بدقة عالية (فقط نصغّر مؤقتاً لو الصورة ضخمة جداً)
    work = img
    if max(orig_w, orig_h) > WORK_MAX:
        sc = WORK_MAX / max(orig_w, orig_h)
        work = cv2.resize(img, (int(orig_w*sc), int(orig_h*sc)), interpolation=cv2.INTER_AREA)

    pad = 24
    padded = cv2.copyMakeBorder(work, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=(255,255,255))
    h, w = padded.shape[:2]

    gc = np.full((h, w), cv2.GC_PR_FGD, dtype=np.uint8)
    gc[:12, :] = cv2.GC_BGD; gc[-12:, :] = cv2.GC_BGD
    gc[:, :12] = cv2.GC_BGD; gc[:, -12:] = cv2.GC_BGD

    dist = np.linalg.norm(padded.astype(np.float32) - np.array([255,255,255], dtype=np.float32), axis=2)
    bg = (dist < 12).astype(np.uint8) * 255
    _, labels = cv2.connectedComponents(bg)
    border = set(labels[0,:]) | set(labels[-1,:]) | set(labels[:,0]) | set(labels[:,-1])
    border.discard(0)
    gc[np.isin(labels, list(border))] = cv2.GC_BGD

    try:
        cv2.grabCut(padded, gc, None, np.zeros((1,65)), np.zeros((1,65)), 5, cv2.GC_INIT_WITH_MASK)
    except: pass

    fg_work = np.where((gc == cv2.GC_FGD) | (gc == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3,3))
    # إغلاق فقط (سدّ الثقوب) — بدون فتح يآكل الحواف
    fg_work = cv2.morphologyEx(fg_work, cv2.MORPH_CLOSE, k3, iterations=1)

    # إزالة الضوضاء الصغيرة فقط (مكونات < 150 بكسل)
    n, lbl, stats, _ = cv2.connectedComponentsWithStats(fg_work, connectivity=8)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] < 150:
            fg_work[lbl == i] = 0

    # إعادة القناع إلى دقة الصورة الأصلية
    if work.shape[:2] != img.shape[:2]:
        fg = cv2.resize(fg_work, (img.shape[1], img.shape[0]), interpolation=cv2.INTER_LINEAR)
    else:
        fg = fg_work

    # إزالة الإطار
    fg = fg[pad:-pad, pad:-pad] if fg.shape[0] > pad*2 else fg

    # حواف ناعمة جداً (3x3, sigma 0.6) — ليس 5x5/1.2
    alpha = cv2.GaussianBlur(fg, (3,3), 0.6).astype(np.float32) / 255.0

    rgb = img.astype(np.float32)

    # decontam لطيف جداً على الحواف (alpha 0.35–0.9) — لا يضخّم الألوان
    a_safe = np.clip(alpha, 0.35, 1.0)[..., None]
    decontam = (rgb - (1.0 - a_safe) * 255.0) / a_safe
    fringe = ((alpha > 0.35) & (alpha < 0.90))[..., None]
    rgb_out = np.where(fringe, np.clip(decontam, 0, 255), rgb)

    rgba = np.dstack([rgb_out.astype(np.uint8), (alpha * 255).astype(np.uint8)])

    # قص مع هامش
    ys, xs = np.where(alpha > 0.05)
    if len(xs):
        y1, y2 = max(0, ys.min()-16), min(rgba.shape[0], ys.max()+16)
        x1, x2 = max(0, xs.min()-16), min(rgba.shape[1], xs.max()+16)
        rgba = rgba[y1:y2, x1:x2]

    # تصغير نهائي فقط إذا تجاوزت MAX_SIDE — بـ INTER_AREA ثم حدة L
    ch, cw = rgba.shape[:2]
    if max(cw, ch) > MAX_SIDE:
        sc = MAX_SIDE / max(cw, ch)
        nw, nh = int(round(cw*sc)), int(round(ch*sc))
        rgb_p = cv2.resize(rgba[...,:3], (nw, nh), interpolation=cv2.INTER_AREA)
        a_p = cv2.resize(rgba[...,3], (nw, nh), interpolation=cv2.INTER_AREA)
        rgb_p = sharpen_luminance_only(rgb_p, radius=1.0, percent=60, threshold=2)
        rgba = np.dstack([rgb_p, a_p])
    else:
        # حتى لو لم نصغّر، حدة خفيفة جداً فقط على L لإزالة نعومة JPEG
        rgb_p = sharpen_luminance_only(rgba[...,:3], radius=0.8, percent=40, threshold=3)
        rgba = np.dstack([rgb_p, rgba[...,3]])

    # حفظ WebP (شفافية + جودة عالية + حجم صغير)
    out_img = Image.fromarray(rgba, "RGBA")
    out_img.save(dst, "WEBP", quality=92, method=6)

    fh, fw = rgba.shape[:2]
    size_kb = os.path.getsize(dst) // 1024
    alpha_pct = (rgba[...,3] < 128).sum() / (fw*fh) * 100
    return orig_w, orig_h, fw, fh, size_kb, alpha_pct

print("\n🎨 معالجة HQ — WebP 2400px + حدة L-only + RGB صحيح\n")
ok = fail = miss = 0
for n in NAMES:
    dst = Path("img") / f"{n}.webp"
    dst.parent.mkdir(exist_ok=True)
    src = find_2x(n)
    if not src:
        print(f"  ⚠️  {n}-2x — لم أجد الصورة")
        miss += 1; continue
    try:
        print(f"  ⏳ {src.name}")
        ow, oh, fw, fh, kb, ap = process_hq(src, dst)
        print(f"      → {dst.name} | {ow}×{oh} → {fw}×{fh} | {kb} KB | شفافية {ap:.1f}%")
        if ap > 55:
            print(f"      ⚠️  شفافية عالية — تحقق من عدم اقتطاع الجسم")
        ok += 1
    except Exception as e:
        print(f"  ❌ {n}: {e}")
        fail += 1

print(f"\n✅ نجحت {ok} | فشلت {fail} | مفقودة {miss}")

print("\n🔗 تحديث devices.json لاستخدام .webp...")
p = Path("data/devices.json")
data = json.loads(p.read_text(encoding="utf-8"))
updated = 0
for d in data:
    if d["id"] in NAMES:
        d["image"] = f"img/{d['id']}.webp"
        updated += 1
p.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"  ✓ {updated} أجهزة محدّثة")

print("\n🚀 للاختبار: ./run.sh")
print("   ثم افتح: http://localhost:8000/device.html?id=victor-88a\n")
