#!/usr/bin/env python3
"""Render store screenshots of the real app (headless Chrome) inside a caption frame.
Run from the repo root: npm run shots  (starts a local static server on port 8766)."""
import os, subprocess, tempfile, time, urllib.parse
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIZES = {  # name: (css w, css h, scale) -> pixels
    'iphone-6.7in-1290x2796': (430, 932, 3),
    'iphone-6.5in-1242x2688': (414, 896, 3),
    'android-phone-1080x2160': (360, 720, 3),
}
def app(**kw): return urllib.parse.urlencode(kw, quote_via=urllib.parse.quote)
SHOTS = [
    ('01-fractions', 'Feet, inches and <em>fractions</em>', 'Type it the way you write it on the board',
     app(e="5' 3 1/2\" + 2' 10 3/4\"", eq=1, den=16, tape='[]')),
    ('02-area', 'Feet × feet =<br><em>square feet</em>', 'Length × length gives area',
     app(e="16' × 8'", eq=1, den=16, tape='[["2\' 6\\" × 4","10\' 0\\""],["5\' 3 1/2\\" + 2\' 10 3/4\\"","8\' 2 1/4\\""]]')),
    ('03-volume', 'Slabs and mulch in <em>cubic yards</em>', 'Add a depth for cubic feet and yards',
     app(e="12' × 10' × 4\"", eq=1, den=16, tape='[]')),
    ('04-rounding', 'Round from <em>1/8 to 1/64</em>', 'It tells you when an answer is rounded',
     app(e="10' 1\" ÷ 3", eq=1, den=16, tape='[]')),
    ('05-studs', 'Stud layout with<br><em>every mark</em>', 'On-center, equal parts and equal gaps',
     app(v='layout', tool='oc', span="12'", oc='16"', den=16, tape='[]')),
    ('06-gaps', 'Equal gaps for <em>balusters</em>', 'Set the largest gap and get the count',
     app(v='layout', tool='gap', span="2' 11 1/4\"", width='1 1/2"', maxgap='4"', den=16, tape='[]')),
]

def main():
    srv = subprocess.Popen(['python3', '-m', 'http.server', '8766', '--bind', '127.0.0.1'], cwd=ROOT,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(0.8)
    try:
        for size, (w, h, sc) in SIZES.items():
            out = os.path.join(ROOT, 'store/screenshots', size); os.makedirs(out, exist_ok=True)
            for name, head, sub, a in SHOTS:
                url = 'http://127.0.0.1:8766/design/frame.html?' + urllib.parse.urlencode({'h': head, 'p': sub, 'app': a})
                path = os.path.join(out, name + '.png')
                subprocess.run(['timeout', '40', 'google-chrome', '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
                                '--disk-cache-size=1', f'--force-device-scale-factor={sc}', f'--window-size={w},{h}',
                                f'--screenshot={path}', url + f'&nc={time.time()}'], check=True, capture_output=True)
                im = Image.open(path).convert('RGB'); assert im.size == (w * sc, h * sc), im.size
                im.save(path)  # no alpha channel (App Store rejects alpha)
            print(size, 'done')
        fg = os.path.join(ROOT, 'store/screenshots/play-feature-graphic-1024x500.png')
        subprocess.run(['timeout', '40', 'google-chrome', '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
                        '--force-device-scale-factor=1', '--window-size=1024,500', f'--screenshot={fg}',
                        f'http://127.0.0.1:8766/design/feature.html?nc={time.time()}'], check=True, capture_output=True)
        Image.open(fg).convert('RGB').save(fg)
    finally:
        srv.terminate()

if __name__ == '__main__':
    main()
