#!/usr/bin/env python3
"""Render the original Pocketwright icon (www/icon.svg) into every icon/splash size.
Needs google-chrome (headless) and Pillow. Run: npm run icons"""
import os, re, subprocess, tempfile, glob
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SVG = open(os.path.join(ROOT, 'www/icon.svg')).read()
BG = (0x1F, 0x2B, 0x38); PAPER = (0xF4, 0xEF, 0xE4)

def render(svg, size=1024):
    with tempfile.TemporaryDirectory() as d:
        src = os.path.join(d, 'i.svg'); out = os.path.join(d, 'i.png')
        open(src, 'w').write(svg)
        subprocess.run(['google-chrome', '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
                        '--default-background-color=00000000', '--force-device-scale-factor=1',
                        f'--window-size={size},{size}', f'--screenshot={out}', 'file://' + src],
                       check=True, capture_output=True)
        return Image.open(out).convert('RGBA').copy()

full = render(SVG).convert('RGB')
# Adaptive-icon foreground: no background, art scaled into the 66% safe zone.
fg_svg = re.sub(r'<rect width="1024" height="1024" fill="#1F2B38"/>', '', SVG)
fg_svg = fg_svg.replace('<g transform="translate(512 245)">', '<g transform="translate(512 512) scale(0.62) translate(-512 -512) translate(512 245)">')
fg = render(fg_svg)

def save(img, path, size):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.resize((size, size), Image.LANCZOS).save(path)

out = os.path.join(ROOT, 'store/icons')
save(full, f'{out}/app-store-1024.png', 1024)          # App Store (no alpha, no rounded corners)
save(full, f'{out}/play-store-512.png', 512)           # Google Play hi-res icon
save(full, os.path.join(ROOT, 'www/icons/icon-512.png'), 512)
save(full, os.path.join(ROOT, 'www/icons/icon-192.png'), 192)
save(full, os.path.join(ROOT, 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'), 1024)

# round variant
mask = Image.new('L', (1024, 1024), 0)
from PIL import ImageDraw
ImageDraw.Draw(mask).ellipse((0, 0, 1023, 1023), fill=255)
roundi = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0)); roundi.paste(full, (0, 0), mask)

dens = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
res = os.path.join(ROOT, 'android/app/src/main/res')
for k, m in dens.items():
    save(full, f'{res}/mipmap-{k}/ic_launcher.png', int(48 * m))
    save(roundi, f'{res}/mipmap-{k}/ic_launcher_round.png', int(48 * m))
    save(fg, f'{res}/mipmap-{k}/ic_launcher_foreground.png', int(108 * m))
bgxml = f'{res}/values/ic_launcher_background.xml'
open(bgxml, 'w').write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#1F2B38</color>\n</resources>\n')

# Splash screens: paper background with the mark centered, same sizes as the template files.
splashes = glob.glob(f'{res}/drawable*/splash.png') + glob.glob(os.path.join(ROOT, 'ios/App/App/Assets.xcassets/Splash.imageset/*.png'))
for p in splashes:
    w, h = Image.open(p).size
    s = Image.new('RGB', (w, h), PAPER)
    icon = full.resize((int(min(w, h) * 0.28),) * 2, Image.LANCZOS)
    m2 = Image.new('L', icon.size, 0); r = icon.size[0] // 5
    ImageDraw.Draw(m2).rounded_rectangle((0, 0, icon.size[0] - 1, icon.size[1] - 1), r, fill=255)
    s.paste(icon, ((w - icon.size[0]) // 2, (h - icon.size[1]) // 2), m2)
    s.save(p)
print('icons and', len(splashes), 'splash files written')
