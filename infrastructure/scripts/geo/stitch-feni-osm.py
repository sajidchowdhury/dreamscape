#!/usr/bin/env python3
"""Stitch fetched OSM XML tiles for Feni into classified GeoJSON layers.

Real data only (OSM, ODbL). Nothing is invented: classes with no data in
the extract are omitted and reported. Output: /tmp/feni-osm/feni-layers.geojson
with layers: boundary, roads, waterways, water_areas, buildings, pois.
"""
import json
import glob
import os
import xml.etree.ElementTree as ET

RAW_DIR = os.environ.get("FENI_OSM_DIR", "/tmp/feni-osm/raw")
BOUNDARY_XML = os.environ.get("FENI_BOUNDARY_XML", "/tmp/feni-upazila-boundary.xml")
OUT = os.environ.get("FENI_LAYERS_OUT", "/tmp/feni-osm/feni-layers.geojson")

LON_MIN, LAT_MIN, LON_MAX, LAT_MAX = 91.3790, 22.9920, 91.4150, 23.0240

ROAD_KINDS = {
    "trunk": "trunk", "primary": "primary", "secondary": "secondary",
    "tertiary": "tertiary", "residential": "residential",
    "unclassified": "street", "living_street": "street",
    "service": "service", "pedestrian": "street", "track": "track",
}
WATER_KINDS = {"river": "river", "stream": "stream", "canal": "canal", "drain": "drain"}
POI_KINDS = {
    "school": "school", "college": "college", "university": "university",
    "hospital": "hospital", "clinic": "clinic", "doctors": "clinic",
    "place_of_worship": "place_of_worship", "mosque": "place_of_worship",
    "marketplace": "market", "police": "police", "fire_station": "fire_station",
    "bank": "bank", "library": "library", "townhall": "civic",
    "community_centre": "civic", "pharmacy": "pharmacy", "bus_station": "transport",
    "ferry_terminal": "transport",
}
LEISURE_KINDS = {"park": "park", "garden": "park", "stadium": "stadium",
                 "sports_centre": "stadium", "playground": "park"}
WATER_AREA_TAGS = ("natural=water", "water=*")

def in_box(lat, lon):
    return LAT_MIN - 0.002 <= lat <= LAT_MAX + 0.002 and LON_MIN - 0.002 <= lon <= LON_MAX + 0.002

def stitch():
    nodes, ways, relations = {}, {}, {}
    for path in sorted(glob.glob(os.path.join(RAW_DIR, "*.xml"))):
        try:
            root = ET.parse(path).getroot()
        except ET.ParseError as exc:
            print(f"skip unparseable {path}: {exc}")
            continue
        for el in root:
            if el.tag == "node":
                nid = int(el.get("id"))
                if nid not in nodes:
                    nodes[nid] = (float(el.get("lat")), float(el.get("lon")))
            elif el.tag == "way":
                wid = int(el.get("id"))
                if wid not in ways:
                    ways[wid] = {
                        "refs": [int(nd.get("ref")) for nd in el.findall("nd")],
                        "tags": {t.get("k"): t.get("v") for t in el.findall("tag")},
                    }
            elif el.tag == "relation":
                rid = int(el.get("id"))
                if rid not in relations:
                    relations[rid] = {
                        "members": [
                            (m.get("type"), int(m.get("ref")), m.get("role"))
                            for m in el.findall("member")
                        ],
                        "tags": {t.get("k"): t.get("v") for t in el.findall("tag")},
                    }
    return nodes, ways, relations

def way_line(way, nodes):
    pts = []
    for ref in way["refs"]:
        if ref in nodes:
            lat, lon = nodes[ref]
            pts.append([round(lon, 6), round(lat, 6)])
    return pts

def centroid(pts):
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    return [round(sum(xs) / len(xs), 6), round(sum(ys) / len(ys), 6)]

def parse_boundary():
    """Feni Sadar Upazila admin boundary (relation 14326698) -> closed rings.

    OSM boundary relations split the outer ring into MULTIPLE ways that must
    be chained by matching endpoints into closed loops. Treating each way as
    its own ring produces degenerate slivers (the original bug).
    """
    root = ET.parse(BOUNDARY_XML).getroot()
    nodes, ways, rel = {}, {}, None
    for el in root:
        if el.tag == "node":
            nodes[int(el.get("id"))] = (float(el.get("lat")), float(el.get("lon")))
        elif el.tag == "way":
            ways[int(el.get("id"))] = [
                int(nd.get("ref")) for nd in el.findall("nd")
            ]
        elif el.tag == "relation":
            rel = el
    members = [(m.get("type"), int(m.get("ref")), m.get("role")) for m in rel.findall("member")]
    outer_way_ids = [ref for typ, ref, role in members if typ == "way" and role == "outer"]

    # Chain open ways into closed loops: extend the chain from its TAIL only
    # (a greedy head match can grab a mid-cycle way and break the loop). If
    # no segment matches the tail, reverse the chain once and keep going.
    segments = []
    for wid in outer_way_ids:
        refs = ways.get(wid, [])
        pts = [r for r in refs if r in nodes]
        if len(pts) >= 2:
            segments.append(pts)

    loops = []
    while segments:
        chain = segments.pop(0)
        while chain[0] != chain[-1] and segments:
            tail = chain[-1]
            taken = False
            for i, seg in enumerate(segments):
                if seg[0] == tail:
                    chain = chain + seg[1:]
                elif seg[-1] == tail:
                    chain = chain + seg[-2::-1]
                else:
                    continue
                segments.pop(i)
                taken = True
                break
            if not taken and chain[0] != chain[-1]:
                # try growing from the other end
                head = chain[0]
                for i, seg in enumerate(segments):
                    if seg[-1] == head:
                        chain = seg[:-1] + chain
                    elif seg[0] == head:
                        chain = seg[1:][::-1] + chain
                    else:
                        continue
                    segments.pop(i)
                    taken = True
                    break
            if not taken:
                break  # genuinely open (incomplete mapping) — report below
        if chain[0] == chain[-1] and len(chain) >= 4:
            loops.append(chain)

    rings = []
    for loop in loops:
        pts = [
            [round(nodes[r][1], 6), round(nodes[r][0], 6)]
            for r in loop
            if r in nodes
        ]
        if len(pts) >= 4:
            rings.append(pts)
    print(f"boundary: chained {len(outer_way_ids)} outer ways into {len(rings)} closed ring(s)")
    return {"type": "MultiPolygon", "coordinates": [[r] for r in rings]}

def main():
    nodes, ways, relations = stitch()
    print(f"stitched: {len(nodes)} nodes, {len(ways)} ways, {len(relations)} relations")

    layers = {"roads": [], "waterways": [], "water_areas": [], "buildings": [], "pois": []}

    for wid, way in ways.items():
        tags = way["tags"]
        pts = way_line(way, nodes)
        if len(pts) < 2:
            continue
        closed = pts[0] == pts[-1]

        hw = tags.get("highway")
        if hw in ROAD_KINDS and not closed:
            layers["roads"].append({
                "kind": ROAD_KINDS[hw], "name": tags.get("name"),
                "oneway": tags.get("oneway") in ("yes", "true", "1"),
                "coordinates": pts,
            })

        ww = tags.get("waterway")
        if ww in WATER_KINDS and not closed:
            layers["waterways"].append({
                "kind": WATER_KINDS[ww], "name": tags.get("name"),
                "coordinates": pts,
            })

        is_water_area = (tags.get("natural") == "water" or
                         tags.get("water") in ("pond", "lake", "riverbank", "reservoir") or
                         tags.get("landuse") == "reservoir")
        if is_water_area and closed:
            layers["water_areas"].append({
                "kind": tags.get("water") or "water", "name": tags.get("name"),
                "coordinates": [pts],
            })

        if "building" in tags and closed:
            layers["buildings"].append({
                "kind": tags.get("building"),
                "name": tags.get("name"),
                "levels": tags.get("building:levels"),
                "height": tags.get("height"),
                "coordinates": [pts],
            })

        # POIs: amenity / leisure — point from area centroid
        amenity, leisure = tags.get("amenity"), tags.get("leisure")
        kind = POI_KINDS.get(amenity) or LEISURE_KINDS.get(leisure)
        if kind:
            loc = centroid(pts) if closed else pts[len(pts) // 2]
            layers["pois"].append({
                "name": tags.get("name"),
                "name_en": tags.get("name:en"),
                "name_bn": tags.get("name:bn"),
                "kind": kind,
                "religion": tags.get("religion"),
                "osm_type": "way",
                "osm_id": wid,
                "coordinates": loc,
            })

    def feature(f, geom_type):
        props = {k: v for k, v in f.items() if k != "coordinates"}
        return {"type": "Feature", "properties": props,
                "geometry": {"type": geom_type, "coordinates": f["coordinates"]}}

    layers_full = {
        "boundary": parse_boundary(),
        "roads": {"type": "FeatureCollection", "features": [feature(f, "LineString") for f in layers["roads"]]},
        "waterways": {"type": "FeatureCollection", "features": [feature(f, "LineString") for f in layers["waterways"]]},
        "water_areas": {"type": "FeatureCollection", "features": [feature(f, "Polygon") for f in layers["water_areas"]]},
        "buildings": {"type": "FeatureCollection", "features": [feature(f, "Polygon") for f in layers["buildings"]]},
        "pois": {"type": "FeatureCollection", "features": [feature(f, "Point") for f in layers["pois"]]},
    }

    # POIs from tagged nodes
    poi_nodes = []
    for path in sorted(glob.glob(os.path.join(RAW_DIR, "*.xml"))):
        try:
            root = ET.parse(path).getroot()
        except ET.ParseError:
            continue
        for el in root:
            if el.tag != "node":
                continue
            tags = {t.get("k"): t.get("v") for t in el.findall("tag")}
            kind = POI_KINDS.get(tags.get("amenity")) or LEISURE_KINDS.get(tags.get("leisure"))
            if kind:
                lat, lon = float(el.get("lat")), float(el.get("lon"))
                if in_box(lat, lon):
                    poi_nodes.append({
                        "name": tags.get("name"),
                        "name_en": tags.get("name:en"),
                        "name_bn": tags.get("name:bn"),
                        "kind": kind,
                        "religion": tags.get("religion"),
                        "osm_type": "node", "osm_id": int(el.get("id")),
                        "coordinates": [round(lon, 6), round(lat, 6)],
                    })
    by_id = {(f["properties"].get("osm_type"), f["properties"].get("osm_id"))
             for f in layers_full["pois"]["features"]}
    for p in poi_nodes:
        if (p["osm_type"], p["osm_id"]) not in by_id:
            layers_full["pois"]["features"].append(
                {"type": "Feature", "properties": {k: v for k, v in p.items() if k != "coordinates"},
                 "geometry": {"type": "Point", "coordinates": p["coordinates"]}}
            )

    counts = {}
    for k, v in layers_full.items():
        if isinstance(v, dict) and "features" in v:
            counts[k] = len(v["features"])
        else:
            counts[k] = ("geometry:" + v.get("type", "?")) if isinstance(v, dict) else "—"
    print(json.dumps(counts, indent=2))
    with open(OUT, "w") as fh:
        json.dump(layers_full, fh, separators=(",", ":"))
    print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes)")

if __name__ == "__main__":
    main()
