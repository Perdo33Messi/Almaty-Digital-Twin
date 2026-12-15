# Data and accuracy

The terrain covers a square 76.8 km across, centred south of downtown Almaty. Building coverage is concentrated in the city. The scene combines snapshots from different dates. Traffic, terrain lighting, river flow and snow cover are simulations.

**Use the map for exploration.** The scene has no independent ground-control check. Image pixel size, stored coordinate precision and screen resolution provide no guarantee of positional accuracy. Avoid using the model for navigation, engineering or property boundaries.

## Sources and reuse

| Layer | Source | Processing |
| --- | --- | --- |
| Buildings, streets, paths, parks and waterways | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [Geofabrik Kazakhstan extract](https://download.geofabrik.de/asia/kazakhstan.html) dated 12 December 2026 | Clipped, simplified and projected. The OSM-derived database is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). |
| Terrain | [Copernicus DEM GLO-30](https://doi.org/10.5270/ESA-c5d3d65), [product and licensing information](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) | Digital surface model resampled to a 30 m grid, with smoothing in urban areas. Elevations reference EGM2008. |
| Satellite imagery | [Copernicus Sentinel-2C Level-2A](https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/S2L2A.html), 23 July 2025 | True colour at 10 m per pixel in the central square and 30 m per pixel across the region. The lake shoreline is estimated from imagery. |
| Kazachka trail | © KazAlpineClub / Viktor Kho, 15 July 2025 local time, [OpenAerialMap](https://map.openaerialmap.org/#/76.973,43.1276,18) · [source metadata](https://api.openaerialmap.org/meta/6876508dde63279136ad9e10) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Cropped and compressed to 7,500 × 5,560 pixels. The 1.36 cm per pixel sampling applies only to this roughly 102 × 76 m patch. Black areas have no imagery. |

Of **118,625 building and building-part records**, 1,415 have height tags, 12,750 use floor-count estimates and 104,460 use estimates based on footprint area and building use. The height-source layer distinguishes these categories. The renderer supplies façades, roof details, tree crowns and approximate landmark models. River widths, bank profiles and water movement are illustrative.

Keep the relevant source credits with redistributed maps, datasets and media. See the [OSM attribution guidelines](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines) and [Copernicus terms](https://dataspace.copernicus.eu/terms-and-conditions).

> Contains modified Copernicus Sentinel data 2025.
>
> Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA. All rights reserved.
>
> The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.

## Coordinates and measurements

The scene uses WGS 84 / UTM zone 43N (EPSG:32643). Local coordinates are metres, with x increasing east, y up and z south. Convert UTM easting E and northing N with these formulas.

```text
x = E − 658000          E = 658000 + x
z = 4790000 − N         N = 4790000 − z
```

The compass follows grid north. The ruler sums horizontal distances in this grid, without accounting for the slope of the ground. Exported GeoJSON uses WGS 84 longitude, latitude order.

## Street names and walking

The [street index](docs/assets/streets.json.gz) uses the same [12 December 2026 Kazakhstan extract](https://download.geofabrik.de/asia/kazakhstan/kazakhstan-261212.osm.pbf) as the geometry. © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The matching script checks road class, endpoints and every retained vertex in order, allowing a decimetre per axis for rounding. This tolerance describes the data join only.

All 42,036 road and path segments were matched. Of those, **9,021 segments** have a name in at least one of the four fields below. This includes 4,487 segments with an English name. Segments without a recorded name remain unnamed. Several segments can belong to the same street. The viewer prioritises the selected language where available, otherwise a recorded local name. The Google Maps links are optional coordinate lookups. Google map tiles and street databases are excluded from the download.

The walking character follows the elevation grid. The game uses approximate footprint and water checks. The road markings, shadows and walkable surfaces are illustrative. Trees, vehicles, steps, gates and bridge decks lack individual collision models. The software renderer uses a simpler road texture and omits the character's contact shadow.

To rebuild the index, download the extract linked above and run these commands from the repository root with Python 3.10 or newer.

```sh
python3 -m pip install osmium pyproj
python3 tools/build_street_names.py kazakhstan-261212.osm.pbf docs/assets/vectors.bin.gz docs/assets/streets.json.gz
```

## Asset formats

Files live in [docs/assets](docs/assets/). All four compressed datasets use gzip. The formats below describe their uncompressed contents. See the decoders in [docs/src](docs/src/).

| File | Layout |
| --- | --- |
| `streets.json.gz` | UTF-8 JSON. The 59,088 entries in `ids` follow the original way and area order. Zero means no name. Positive entries use one-based indexing into `names`, whose rows are `[name, name:kk, name:ru, name:en]`. |
| `terrain.bin.gz` | 2,561 × 2,561 samples in row-major order from the northwest corner at local (−38,400, −23,040). Columns increase x and rows increase z by 30 m. The first half holds low bytes and the second half high bytes. Combine corresponding bytes, ZigZag-decode each unsigned 16-bit value and sum deltas from zero at the start of each row. Multiply by 0.5 for metres. |
| `vectors.bin.gz` | Three counts followed by 118,625 building records, 59,088 way or area records and 2,175 tree points. All fields use ZigZag-encoded integers stored in unsigned 7-bit varints, least significant group first. |
| `trees.bin.gz` | Additional vegetation placements. Read signed little-endian 16-bit pairs of x and z deltas in metres. Sum from (0, 0) across the entire stream. |


In the vector file each geometry begins with a point count, then pairs of x and z deltas in decimetres. Reset the accumulator to (0, 0) for each geometry.

- Building fields are `id, height, base, flags, geometry`. Heights and base offsets are decimetres. The lowest two flag bits select the model. Bits 2–3 select tagged height (0), floor count (1) or area and use (2). Bit 4 marks a building part.
- Way fields are `kind, width, oneWay, geometry`. Road and path types 1–7 account for 42,036 records. Type 8 covers 900 waterway lines. Linear feature widths are in decimetres.
- Tree points in this file use absolute local x and z coordinates in decimetres.

`city.webp` and `region.webp` are satellite textures. `kazachka.webp` contains the trail orthophoto. The renderer uses `relief.webp`, `shore.webp` and `stone.webp` for shading, shoreline blending and material detail. The browser draws four tree silhouettes procedurally.

The browser builds water surfaces from type-8 polylines in `vectors.bin.gz`. It removes duplicate ways, clips the channels around road crossings and drapes the resulting shapes over the terrain. Widths, flow and crossing clearances are approximate.

## Local GeoTIFF overlay

In the layer panel, choose the local orthophoto option. The browser reads the file locally, changes the surface colour and keeps terrain and building heights intact. Reload to clear the overlay.

Use a north-up, unrotated EPSG:32643 GeoTIFF with 8-bit RGB or RGBA channels. The centre must lie inside the explorable area (local x from −19,200 to 19,200 m and z from −13,800 to 32,200 m). The importer accepts up to 64 million pixels and 256 MB per image. It limits the longest side of the rendered texture to 4,096 pixels.
