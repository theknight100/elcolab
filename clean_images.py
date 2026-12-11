import json, re

def is_valid(img):
    if not img: return False
    if img.startswith('data:image/'): return True
    if img.startswith('img/'): return True
    if img.startswith('http'): return True
    return False

with open('data/devices.json', 'r', encoding='utf-8') as f:
    devices = json.load(f)

cleaned = 0
for d in devices:
    if 'image' in d and not is_valid(d['image']):
        print(f"  🧹 {d.get('name','?')}: {d['image'][:40]}... → مسح")
        d['image'] = ''
        cleaned += 1
    for v in d.get('variants', []):
        if 'image' in v and not is_valid(v['image']):
            print(f"  🧹 {d.get('name','?')} / {v.get('model','?')}: → مسح")
            v['image'] = ''
            cleaned += 1

with open('data/devices.json', 'w', encoding='utf-8') as f:
    json.dump(devices, f, ensure_ascii=False, indent=2)

print(f"✓ تم تنظيف {cleaned} حقل")
