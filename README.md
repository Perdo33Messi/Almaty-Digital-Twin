# Almaty Digital Twin

Find a street, walk through Almaty in third person, then fly up to the snowfields of the Tian Shan.

<!-- DEMO -->
[**Open the 3D map**](https://rawcdn.githack.com/Perdo33Messi/Almaty-Digital-Twin/58a5cb2e7659cd2c56aeece6d48ca9d6ee2d92df/docs/index.html) · [**Walk in Almaty**](https://rawcdn.githack.com/Perdo33Messi/Almaty-Digital-Twin/58a5cb2e7659cd2c56aeece6d48ca9d6ee2d92df/docs/index.html#walk) · [River flight](https://rawcdn.githack.com/Perdo33Messi/Almaty-Digital-Twin/58a5cb2e7659cd2c56aeece6d48ca9d6ee2d92df/docs/index.html#river) · [Big Almaty Lake](https://rawcdn.githack.com/Perdo33Messi/Almaty-Digital-Twin/58a5cb2e7659cd2c56aeece6d48ca9d6ee2d92df/docs/index.html#lake) · [Tian Shan](https://rawcdn.githack.com/Perdo33Messi/Almaty-Digital-Twin/58a5cb2e7659cd2c56aeece6d48ca9d6ee2d92df/docs/index.html#peaks) · [Data](https://github.com/Perdo33Messi/Almaty-Digital-Twin/blob/main/DATA.md)

The interactive preview loads this public repository through [raw.githack.com](https://raw.githack.com/). If you see an external content notice, select **Open the page**. For the river flight, choose **Follow the river** after the map opens.
<!-- /DEMO -->

[中文地图](https://rawcdn.githack.com/Perdo33Messi/Almaty-Digital-Twin/58a5cb2e7659cd2c56aeece6d48ca9d6ee2d92df/docs/index.html?lang=zh) · [直接进入步行模式](https://rawcdn.githack.com/Perdo33Messi/Almaty-Digital-Twin/58a5cb2e7659cd2c56aeece6d48ca9d6ee2d92df/docs/index.html?lang=zh#walk) · [中文部署说明](PUBLISH.zh-CN.md)

![Hotel Kazakhstan and the Kök Töbe TV tower against the foothills of the Tian Shan](docs/images/almaty.jpg)

The explorer runs in a browser and uses local map data. No API key or map server is required. The interface is available in **English, 中文, Русский, Қазақша and Deutsch**.

## Explore on foot

| Find Dostyk Avenue | Walk along the avenue |
| --- | --- |
| ![Dostyk Avenue highlighted on the map with its Kazakh and Russian names](screenshots/dostyk-map.jpg) | ![Third-person view of the traveller on tree-lined Dostyk Avenue](screenshots/dostyk-walk.jpg) |

The map opens with **north at the top**. Drag to rotate, then click the compass to face north again. Switching destinations keeps your heading. Selecting a tour or flight lets the camera follow the route.

Select **Streets**, search for **Dostyk** or **Достық**, then choose **Walk from here**. You can also click a street label to see its local names, check the coordinates on Google Maps or start walking there.

The map shows names for **9,021 street and path segments** from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Zoom in for smaller streets, or toggle **Street names** in Layers.

- Click **Walk** or press **F** to begin near the map centre. The fragment `#walk` opens the city on foot.
- Move with **WASD** or the **arrow keys**. Hold **Shift** to run. Drag to look around and scroll to adjust the camera distance.
- On a phone, use the left joystick and drag the scene to turn. Push the joystick to the rim to run. Pinch to zoom.
- Click **Exit walk** or press **Esc** to return to the map where you stopped.

Walking uses approximate building outlines and a terrain model. Simulated traffic pauses during a walk. The map works offline. An optional Google Maps link opens the selected simulated location in a separate tab.

<details>
<summary>中文操作指南</summary>

地图默认北朝上。拖动可旋转视角，点击顶部指南针可重新朝北。切换景点时会保留当前朝向。

1. 点击 **街道**，搜索 **Dostyk** 或 **Достық**，选择结果后点击 **从这里步行**。也可以按 **F** 从地图中心附近出发。
2. 电脑上用 **WASD** 或方向键移动，按住 **Shift** 奔跑，拖动鼠标转动视角。手机上用左下角摇杆移动，拖动画面转向。
3. 点击 **退出步行** 或按 **Esc**，地图会回到你停下的位置。

街名来自 OpenStreetMap。没有名称记录的路段保持空白。街道详情中的 Google 地图链接可用于核对位置。

</details>

## Take a flight

| [Big Almaty Lake](docs/images/big-almaty-lake.jpg) · 6 | [Tian Shan](docs/images/tian-shan.jpg) · 7 |
| --- | --- |
| ![Lake reflections and forested slopes](docs/images/big-almaty-lake.jpg) | ![Snow-covered peaks south of Almaty](docs/images/tian-shan.jpg) |

[**Esentai River · 5**](https://rawcdn.githack.com/Perdo33Messi/Almaty-Digital-Twin/58a5cb2e7659cd2c56aeece6d48ca9d6ee2d92df/docs/index.html#river)

[![Low flight over the tree-lined Esentai channel](docs/images/esentai.jpg)](https://rawcdn.githack.com/Perdo33Messi/Almaty-Digital-Twin/58a5cb2e7659cd2c56aeece6d48ca9d6ee2d92df/docs/index.html#river)

Press **5**, **6** or **7** and wait for the camera to arrive. The button above the destination strip starts a river flight or an orbit. Drag the scene to take over. Use the sun, sunset and moon controls to see the same place under different lighting.

## Run locally

From the repository root, start a static server with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Open [the city](http://127.0.0.1:8000/) or [the lake](http://127.0.0.1:8000/?lang=en#lake). The web version loads separate data files over HTTP. For a file you can open directly, use the offline build below.

For reflections and moving water, use a browser with WebGL 2 and graphics acceleration. A WebAssembly renderer provides a simpler view on devices without WebGL 2. Select the lower quality preset if navigation is slow.

### Offline build

```sh
python3 tools/build.py
```

Open `dist/Almaty.html` in a browser. The build uses only the Python standard library. It embeds the code, map data, thumbnails and aerial imagery in one file.

### Controls

| Action | Desktop |
| --- | --- |
| Rotate or tilt | Left drag |
| Pan | Right drag or Shift + drag |
| Zoom | Wheel or + / − |
| Move, climb or descend | W A S D, E / Q |
| Turn, tilt or move faster | Arrow keys, Shift |
| Jump to a destination | 1–8 |
| Play or stop the tour | Space |
| Hide or restore controls | V |
| Measure a route and export GeoJSON | M, then click points |
| Reset to the city or exit the current tool | R or Esc |

On touchscreens, drag with one finger to rotate, use two fingers to pan or pinch to zoom, and swipe the destination strip to see all eight views.

## Explore the data

The terrain spans **76.8 × 76.8 km**. The city model contains **118,625 building and building-part records** and **42,036 road and path segments**. Select a building to see the source of its height. Turn on the height-source layer for a citywide comparison. You can also import a local georeferenced image from the layers panel.

This is a visual reconstruction. Most building heights are estimates. Snow cover, lighting, vehicle traffic and water movement are simulated. The high-resolution aerial view covers a small section of the Kazachka trail. See [Data and accuracy](DATA.md) for source dates, resolution, coordinates and limitations.

## Development

The live site is the `docs/` directory. The scripts run in the order listed in [index.html](docs/index.html). The browser caches assets separately and requests the large trail image only when needed.

| Path | Purpose |
| --- | --- |
| [src/scene.js](docs/src/scene.js) and [src/assets.js](docs/src/assets.js) | Scene state, coordinate transforms, asset loading and binary decoders |
| [src/terrain.js](docs/src/terrain.js), [city.js](docs/src/city.js), [water.js](docs/src/water.js) | Terrain tiles, buildings, trees, traffic and river geometry |
| [src/shaders.js](docs/src/shaders.js), [renderer.js](docs/src/renderer.js), [fallback.js](docs/src/fallback.js) | WebGL shading, lake reflections and the WebAssembly fallback |
| [src/start.js](docs/src/start.js), [flight.js](docs/src/flight.js), [controls.js](docs/src/controls.js) | Shareable destinations, flight paths and user input |
| [src/streets.js](docs/src/streets.js) and [build_street_names.py](tools/build_street_names.py) | Projected labels, local multilingual search and street data preparation |
| [src/walking.js](docs/src/walking.js), [avatar.js](docs/src/avatar.js), [collision.js](docs/src/collision.js) | Movement, character animation, close-up road textures and collision checks |
| [src/tools.js](docs/src/tools.js), [imagery.js](docs/src/imagery.js), [i18n.js](docs/src/i18n.js) | Measurement, image import and translations |

Run `python3 tests/check.py` to validate the assets and local references. If Node.js is installed, this also checks JavaScript syntax. The optional browser tests require Python Playwright and Chromium.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/browser.py
python3 tests/browser.py --webgl
python3 tools/build.py
python3 tests/browser.py --offline
```

## Credits

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Contains modified Copernicus Sentinel data 2025 and Copernicus WorldDEM-30. Aerial imagery © KazAlpineClub / Viktor Kho, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [DATA.md](DATA.md) for the full notices and data licenses.

[Three.js](https://threejs.org/), [fflate](https://github.com/101arrowz/fflate), [Proj4js](https://github.com/proj4js/proj4js) and [GeoTIFF.js](https://geotiffjs.github.io/) ship with their license notices in [docs/vendor](docs/vendor/). The project does not specify a separate open-source license for the original application code.
