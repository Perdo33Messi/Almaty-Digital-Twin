#!/usr/bin/env python3
"""Create the Almaty digital twin's street-name index from the original Geofabrik extract.

Requires Python 3.10+, osmium and pyproj. Provide the paths to
kazakhstan-261212.osm.pbf and docs/assets/vectors.bin.gz, then the output path.
© OpenStreetMap contributors. Derived data distributed under the ODbL 1.0.
"""
import argparse
import collections
import gzip
import hashlib
import json
import sys
from pathlib import Path

import osmium
from pyproj import Transformer

SOURCE = "https://download.geofabrik.de/asia/kazakhstan/kazakhstan-261212.osm.pbf"
MD5 = "91391a0bbdfda0324639c85c8e3059e6"


def varints(path):
    raw = gzip.decompress(path.read_bytes())
    value = shift = 0
    for b in raw:
        value += (b & 127) << shift
        if b >= 128:
            shift += 7
        else:
            yield (value >> 1) ^ -(value & 1)
            value = shift = 0


def decode(path):
    stream = iter(varints(path))
    vi = stream.__next__
    nb, nr, nt = vi(), vi(), vi()
    for _ in range(nb):
        vi(), vi(), vi(), vi()
        for _ in range(vi() * 2):
            vi()
    roads = []
    for _ in range(nr):
        kind, width, oneway = vi(), vi(), vi()
        line, x, z = [], 0, 0
        for _ in range(vi()):
            x += vi()
            z += vi()
            line.append((x, z))
        roads.append((kind, width, oneway, line))
    for _ in range(nt * 2):
        vi()
    assert next(stream, None) is None
    return roads


def extract(pbf):
    """Index OSM highways by both exact end nodes, using the vector quantisation."""
    pbf = Path(pbf)
    with pbf.open("rb") as src:
        digest = hashlib.md5()
        for chunk in iter(lambda: src.read(1024 * 1024), b""):
            digest.update(chunk)
        if digest.hexdigest() != MD5:
            raise ValueError("The input is not the expected Kazakhstan extract for 2026-12-12")
    proj = Transformer.from_crs("EPSG:4326", "EPSG:32643", always_xy=True)
    fp = (osmium.FileProcessor(pbf, osmium.osm.NODE | osmium.osm.WAY)
          .with_locations("sparse_mem_array")
          .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
          .with_filter(osmium.filter.KeyFilter("highway")))
    index = collections.defaultdict(list)
    keys = ("name", "name:kk", "name:ru", "name:en")
    for way in fp:
        if len(way.nodes) < 2:
            continue
        a = way.nodes[0].location
        if not (a.valid() and 76.5 <= a.lon <= 77.4 and 42.8 <= a.lat <= 43.6):
            continue
        try:
            pts = [(n.lon, n.lat) for n in way.nodes]
        except osmium.InvalidLocationError:
            continue
        east, north = proj.transform(*zip(*pts))
        path = [(round((x - 658000) * 10), round((4790000 - z) * 10)) for x, z in zip(east, north)]
        names = tuple(way.tags.get(k, "").strip() for k in keys)
        index[(path[0], path[-1])].append((way.id, way.tags["highway"], names, path))
    return index


# Road categories encoded by the scene. Filter before considering labels so an
# unnamed path cannot inherit the name of a road sharing its two endpoints.
HIGHWAYS = {
    1: {"primary", "motorway"},
    2: {"secondary"},
    3: {"tertiary", "primary_link", "secondary_link", "tertiary_link", "motorway_link"},
    4: {"residential", "living_street", "unclassified"},
    5: {"service"},
    6: {"footway", "steps", "pedestrian", "cycleway"},
    7: {"path", "track"},
}


def near(point):
    x, z = point
    for i in (0, 1, -1):
        for j in (0, 1, -1):
            yield x + i, z + j


def same_geometry(points, whole):
    """Every retained node must occur in order, within one decimetre per axis."""
    if not points or len(points) > len(whole):
        return False
    it = iter(whole)
    for x, z in points:
        if not any(abs(x - a) <= 1 and abs(z - b) <= 1 for a, b in it):
            return False
    return True


def match(index, kind, line):
    # Simplification preserves the endpoints, the way direction, and an
    # ordered subset of the source nodes. Never look up a nearest street.
    candidates = [
        row for a in near(line[0]) for b in near(line[-1])
        for row in index.get((a, b), ())
        if row[1] in HIGHWAYS[kind] and same_geometry(line, row[3])
    ]
    names = {row[2] for row in candidates}
    if not names:
        return None, "unmatched"
    if len(names) != 1:
        return None, "conflicting"
    return next(iter(names)), "unique" if len(candidates) == 1 else "identicalLabels"


def build(roads, index):
    lookup = {}
    ids = [0] * len(roads)
    stats = dict(roads=0, unique=0, identicalLabels=0, conflicting=0, unmatched=0, labeled=0)
    for i, (kind, _, _, line) in enumerate(roads):
        if kind not in HIGHWAYS:
            continue
        stats["roads"] += 1
        labels, result = match(index, kind, line)
        stats[result] += 1
        if labels and any(labels):
            ids[i] = lookup.setdefault(labels, len(lookup) + 1)
            stats["labeled"] += 1
    return {
        "source": SOURCE,
        "credit": "© OpenStreetMap contributors",
        "license": "https://opendatacommons.org/licenses/odbl/1-0/",
        "match": "OSM highway class, endpoints and every retained vertex in order, ±0.1 m per axis",
        "stats": stats,
        "names": list(lookup),
        "ids": ids,
    }


def write(data, output):
    print(data["stats"], "label sets:", len(data["names"]), file=sys.stderr)
    raw = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    output.write_bytes(gzip.compress(raw, mtime=0) if output.suffix == ".gz" else raw)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pbf", type=Path, help=SOURCE)
    parser.add_argument("vectors", type=Path, help="docs/assets/vectors.bin.gz")
    parser.add_argument("output", type=Path, help="compact JSON, gzip if the path ends in .gz")
    args = parser.parse_args()
    write(build(decode(args.vectors), extract(args.pbf)), args.output)
