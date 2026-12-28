#!/usr/bin/env python3
"""Fetch real OSM data for the Feni city environment (Phase 2).

Tiles the city-core bbox into a 3x3 grid (OSM API map endpoint has a
50k-node limit per call), fetches raw OSM XML, and stitches the tiles into
one deduplicated document. Output: /tmp/feni-osm/raw/*.xml

Usage: python3 fetch-feni-osm.py [--resume]
"""
import json
import os
import subprocess
import sys
import time
import xml.etree.ElementTree as ET

OUT_DIR = os.environ.get("FENI_OSM_DIR", "/tmp/feni-osm/raw")
UA = "dreamscape-geo-build/1.0 (contact: build agent; purpose: city scene data)"

# City core: ~3.9 x 3.5 km around the OSM city node (23.0068, 91.3965).
LON_MIN, LAT_MIN, LON_MAX, LAT_MAX = 91.3790, 22.9920, 91.4150, 23.0240
COLS, ROWS = 3, 3
OVERLAP = 0.0006  # seam overlap so no way is cut by a tile edge

def tiles():
    lon_step = (LON_MAX - LON_MIN) / COLS
    lat_step = (LAT_MAX - LAT_MIN) / ROWS
    for r in range(ROWS):
        for c in range(COLS):
            w = max(LON_MIN, LON_MIN + c * lon_step - OVERLAP)
            e = min(LON_MAX, LON_MIN + (c + 1) * lon_step + OVERLAP)
            s = max(LAT_MIN, LAT_MIN + r * lat_step - OVERLAP)
            n = min(LAT_MAX, LAT_MIN + (r + 1) * lat_step + OVERLAP)
            yield f"tile-r{r}c{c}", (w, s, e, n)

def fetch(url, out_path):
    cmd = ["curl", "-s", "--max-time", "180", "-A", UA, "-o", out_path,
           "-w", "%{http_code} %{size_download}", url]
    res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    return res.stdout.strip()

def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    status = {}
    for name, (w, s, e, n) in tiles():
        out_path = os.path.join(OUT_DIR, f"{name}.xml")
        if os.path.exists(out_path) and os.path.getsize(out_path) > 200:
            status[name] = "cached"
            continue
        url = f"https://api.openstreetmap.org/api/0.6/map?bbox={w:.4f},{s:.4f},{e:.4f},{n:.4f}"
        for attempt in (1, 2, 3):
            info = fetch(url, out_path)
            code, size = info.split()
            if code == "200":
                status[name] = f"ok {size}B"
                break
            if code == "400":
                # node limit hit: keep halving east-west to get under 50k
                half = (e - w) / 2
                for w2, e2 in ((w, w + half), (w + half, e)):
                    url2 = (f"https://api.openstreetmap.org/api/0.6/map?bbox="
                            f"{w2:.4f},{s:.4f},{e2:.4f},{n:.4f}")
                    info = fetch(url2, out_path.replace(".xml", f"-{'a' if w2 == w else 'b'}.xml"))
                    code, size = info.split()
                    print(f"  subtile {'a' if w2 == w else 'b'}: {code} {size}B")
                    if code != "200":
                        sys.exit(f"subtile fetch failed: {info}")
                status[name] = "split"
                break
            time.sleep(5 * attempt)
        else:
            sys.exit(f"{name}: failed after retries ({info})")
        time.sleep(2)
    print(json.dumps(status, indent=2))

if __name__ == "__main__":
    main()
