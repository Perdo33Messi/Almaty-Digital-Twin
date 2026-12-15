"""Package the static viewer and its local data into a single, offline HTML file."""
import base64
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "docs"
OUTPUT = ROOT / "dist" / "Almaty.html"


def data_url(path):
    kind = {
        ".svg": "image/svg+xml",
        ".jpg": "image/jpeg",
        ".webp": "image/webp",
        ".wasm": "application/wasm",
    }.get(path.suffix, "application/octet-stream")
    payload = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{kind};base64,{payload}"


def bundle():
    html = (SITE / "index.html").read_text(encoding="utf-8")
    css = (SITE / "style.css").read_text(encoding="utf-8")
    html = html.replace('<link rel="stylesheet" href="style.css" />', f"<style>\n{css}\n</style>")
    html = html.replace('href="favicon.svg"', 'href="' + data_url(SITE / "favicon.svg") + '"')
    html = re.sub(r'\s*<meta\s+(?:property="og:[^"]+"|name="twitter:[^"]+")[^>]*>', "", html)
    html = re.sub(r'(?:assets/thumbs|images)/[a-z-]+\.jpg', lambda m: data_url(SITE / m[0]), html)
    names = [
        "city.webp", "region.webp", "shore.webp", "stone.webp", "relief.webp",
        "kazachka.webp", "terrain.bin.gz", "vectors.bin.gz", "trees.bin.gz", "streets.json.gz",
        "software.wasm",
    ]
    assets = {name: data_url(SITE / "assets" / name) for name in names}

    def inline(match):
        path = match[1]
        text = (SITE / path).read_text(encoding="utf-8")
        if "</script" in text.lower():
            raise ValueError("Unexpected script closing tag in " + path)
        prefix = ""
        if path == "src/assets.js":
            prefix = "<script>window.ALMATY_ASSETS=" + json.dumps(assets, separators=(",", ":")) + ";</script>\n"
        return prefix + "<script>\n" + text + "\n</script>"

    html = re.sub(r'<script src="((?:vendor|src)/[\w.-]+\.js)"></script>', inline, html)
    if "window.ALMATY_ASSETS=" not in html or "<script src=" in html or 'href="style.css"' in html:
        raise ValueError("Expected a self-contained page. Verify the script and style tags.")
    OUTPUT.parent.mkdir(exist_ok=True)
    OUTPUT.write_bytes(html.encode("utf-8"))
    print(f"Wrote {OUTPUT.relative_to(ROOT)} ({OUTPUT.stat().st_size:,} bytes)")


if __name__ == "__main__":
    bundle()
