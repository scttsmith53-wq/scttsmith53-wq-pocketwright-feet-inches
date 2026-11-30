#!/usr/bin/env python3
"""Regenerate store/listing.md (from store/listing.json) and store/ui-text.md (from the app source)."""
import json, re, html, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
d = json.load(open('store/listing.json')); a = d['app_store']; g = d['google_play']
assert g['full_description'] == a['description']
lim = {'name': 30, 'subtitle': 30, 'promotional_text': 170, 'keywords': 100, 'description': 4000}
for k, l in lim.items(): assert len(a[k]) <= l, k
assert len(g['title']) <= 30 and len(g['short_description']) <= 80 and len(g['full_description']) <= 4000
md = f"""# Pocketwright: Feet & Inches (store listing copy)

Price: **$2.99 USD** one-time (paid upfront). No in-app purchases, no subscription, no ads.
Developer and seller: Scott Smith. Brand: Pocketwright by Infinity Digital Development.
Privacy policy and support URLs are entered in App Store Connect / Play Console at submission (see SUBMISSION.md); they are not part of this listing copy.

## Apple App Store
| Field | Text | Chars / limit |
|---|---|---|
| Name | {a['name']} | {len(a['name'])}/30 |
| Subtitle | {a['subtitle']} | {len(a['subtitle'])}/30 |
| Promotional text | {a['promotional_text']} | {len(a['promotional_text'])}/170 |
| Keywords | {a['keywords']} | {len(a['keywords'])}/100 |
| Primary / secondary category | {a['primary_category']} / {a['secondary_category']} | |

### Description ({len(a['description'])}/4000)
{a['description']}

## Google Play
| Field | Text | Chars / limit |
|---|---|---|
| Title | {g['title']} | {len(g['title'])}/30 |
| Short description | {g['short_description']} | {len(g['short_description'])}/80 |
| Category | {g['category']} | |

### Full description ({len(g['full_description'])}/4000)
Same text as the App Store description above.
"""
open('store/listing.md', 'w').write(md)

src = open('www/index.html').read()
body = re.sub(r'<script.*?</script>|<style.*?</style>|<svg.*?</svg>', '', src, flags=re.S)
txt = html.unescape(re.sub(r'<[^>]+>', '\n', body))
lines = [l.strip() for l in txt.split('\n') if l.strip()]
js = open('www/js/app.js').read() + open('www/js/engine.js').read()
msgs = sorted(set(m[1] for m in re.findall(r"CalcError\(([`'\"])(.+?)\1\)", js)))
tmpl = re.findall(r"out\.innerHTML = `(.*?)`", js, flags=re.S)
out = "# Pocketwright: Feet & Inches: in-app UI text\n\n## Screen text (index.html)\n" + "\n".join('- ' + l for l in lines)
out += "\n\n## Error messages\n" + "\n".join('- ' + m for m in msgs)
out += "\n\n## Layout result templates (values filled in at runtime; member/space/gap are singular when the count is 1)\n" + "\n".join('- ' + re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', e)) for e in tmpl)
out += "\n\n## Other runtime strings\n- ≈ rounded to the nearest 1/16\" (shown on the calculator and the layout tools only when a shown value was rounded; the denominator follows the setting)\n- area / volume labels under results\n- Layout list labels: \"Marks between the end members, from the start:\" (On-center), \"Marks from the start:\" (Divide), \"Near edge of each member, from the start:\" (Equal gaps)\n- Placeholder: Try 5' 3 1/2\" + 2' 10 3/4\"\n- More errors: There is an extra ). / A unit is in the wrong place. / Missing an operator. / Can't add or subtract a length and a plain number. Add a unit, like 3\" or 3'.\n- Equal gaps special cases: \"No members needed: the whole span is within the max gap.\" otherwise \"<n> equal gaps of <gap>, including both ends.\"\n"
open('store/ui-text.md', 'w').write(out)
print('ok')
