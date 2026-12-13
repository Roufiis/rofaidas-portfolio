"""Seasonal editions. Runs in the deploy workflow before the site goes up.

While a season is on (dates in seasons.json, Cairo time), every image the page and its
styles use that has a "-<season>" twin is swapped for the twin, and the season's script is
added. Outside the dates nothing changes, so the original site goes back up by itself.
The original images are never edited.

  python3 tools/season.py site            # decide by today's date
  SEASON=winter python3 tools/season.py site   # force a season (previews)
  SEASON=none python3 tools/season.py site     # force the original
"""
import json, os, re, sys, datetime
root = sys.argv[1] if len(sys.argv) > 1 else "site"
here = os.path.dirname(os.path.abspath(__file__))
seasons = json.load(open(os.path.join(here, "..", "seasons.json")))

def today_cairo():
    now = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=2)
    return now.strftime("%m-%d")

def active(s, md):
    a, b = s["from"], s["to"]
    return (a <= md <= b) if a <= b else (md >= a or md <= b)   # a window can run over New Year

force = os.environ.get("SEASON", "").strip()
if force:
    season = None if force == "none" else next((s for s in seasons if s["name"] == force), None)
else:
    md = today_cairo()
    season = next((s for s in seasons if active(s, md)), None)
if not season:
    print("season: none (original site)"); sys.exit(0)

name = season["name"]
pat = re.compile(r'((?:\.\./)?(?:a|l)/)([A-Za-z0-9_-]+)\.webp')
def swap(m):
    d, base = m.group(1), m.group(2)
    twin = os.path.join(root, d.replace("../", ""), f"{base}-{name}.webp")
    return f"{d}{base}-{name}.webp" if os.path.exists(twin) else m.group(0)

swapped = 0
for rel in ["index.html", "css/style.css"]:
    p = os.path.join(root, rel); s = open(p, encoding="utf-8").read()
    s2, n = pat.subn(swap, s)
    if rel == "index.html":
        s2 = s2.replace('<html lang="en">', f'<html lang="en" data-season="{name}">', 1)
        for js in season.get("scripts", []):
            tag = f'<script src="{js}?v=1" defer></script>\n</body>'
            s2 = s2.replace("</body>", tag, 1)
    swapped += sum(1 for a, b in zip(pat.findall(s), pat.findall(s2)) if a != b)
    open(p, "w", encoding="utf-8").write(s2)
print(f"season: {name} ({swapped} image links swapped)")
