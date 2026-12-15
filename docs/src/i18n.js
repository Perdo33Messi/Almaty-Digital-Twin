(() => {
  'use strict';
  const dictionary = {
    "街道": ["Streets", "Улицы", "Көшелер", "Straßen"],
    "步行": ["Walk", "Пешком", "Жаяу", "Zu Fuß"],
    "搜索街道": ["Find a street", "Найти улицу", "Көше іздеу", "Straße suchen"],
    "街道名称": ["Street names", "Названия улиц", "Көше атаулары", "Straßennamen"],
    "步行模式 · F": ["Walk · F", "Пешком · F", "Жаяу · F", "Zu Fuß · F"],
    "步行模式": ["Walking mode", "Пеший режим", "Жаяу жүру", "Zu Fuß"],
    "在 Google 地图中查看": ["View on Google Maps", "Открыть в Google Картах", "Google карталарында ашу", "In Google Maps öffnen"],
    "退出步行": ["Exit walk", "Выйти", "Шығу", "Beenden"],
    "移动摇杆": ["Movement joystick", "Джойстик движения", "Қозғалыс джойстигі", "Steuerknüppel"],
    "WASD / 方向键移动 · Shift 奔跑 · 拖动转向": ["WASD or arrows to move · Shift to run · Drag to look around", "WASD / стрелки — движение · Shift — бег · Перетащите для обзора", "WASD / бағыттауыштар — жүру · Shift — жүгіру · Сүйреп бұру", "WASD / Pfeile zum Gehen · Shift zum Rennen · Ziehen zum Drehen"],
    "摇杆移动 · 拖动转向": ["Move with the joystick · Drag to look around", "Джойстик для ходьбы · Жест для обзора", "Джойстикпен жүру · Сүйреп бұру", "Gehen mit Joystick · Ziehen zum Drehen"],
    "从这里步行": ["Walk from here", "Идти отсюда", "Осы жерден жүру", "Hier losgehen"],
    "此处无法落脚，请选择附近街道": ["Choose a nearby street with room to walk.", "Выберите доступную улицу поблизости.", "Жақын маңдағы ашық көшені таңдаңыз.", "Bitte eine begehbare Straße in der Nähe wählen."],
    "未找到街道": ["No matching streets", "Улицы не найдены", "Ешбір көше табылмады", "Keine Straße gefunden"],
    "附近街道": ["Nearby streets", "Ближайшие улицы", "Жақын көшелер", "Straßen in der Nähe"],
    "更多街道": ["Show more streets", "Ещё улицы", "Тағы көшелер", "Weitere Straßen"],
    "搜索结果 · {0}": ["Matches · {0}", "Найдено · {0}", "Нәтижелер · {0}", "Treffer · {0}"],
    当前叠加影像: [
      'Current overlay',
      'Наложенное изображение',
      'Қабаттасқан кескін',
      'Aktuelle Überlagerung',
    ],
    '原图 {0} × {1} px': [
      'Original {0} × {1} px',
      'Оригинал {0} × {1} px',
      'Бастапқы өлшемі {0} × {1} px',
      'Originalbild {0} × {1} px',
    ],
    '原始像元 {0} m': [
      'Source pixel size {0} m',
      'Размер исходного пикселя {0} м',
      'Бастапқы пиксель өлшемі {0} м',
      'Originale Pixelgröße {0} m',
    ],
    '三维纹理 {0} × {1} px': [
      '3D texture {0} × {1} px',
      'Текстура 3D-модели {0} × {1} px',
      '3D текстурасы {0} × {1} px',
      '3D-Textur {0} × {1} px',
    ],
    定位影像: ['Go to image', 'К снимку', 'Кескінге өту', 'Zum Bild'],
    移除影像: ['Remove image', 'Убрать снимок', 'Кескінді алып тастау', 'Bild entfernen'],
    本地正射影像: ['Local orthophoto', 'Свой ортофотоплан', 'Жергілікті ортофото', 'Lokales Orthofoto'],
    '可将阿拉木图的航测正射影像贴到三维地表。文件只在此页读取，刷新后恢复原图。只替换地表颜色，地形和建筑高度保持不变。':
      [
        'Drape an orthophoto of Almaty over the 3D terrain. The file stays in your browser. Reload the page to restore the original imagery. Only the surface colours change. Terrain and building heights stay the same.',
        'Наложите ортофотоплан Алматы на 3D-рельеф. Файл обрабатывается только в браузере. Обновите страницу, чтобы вернуть исходный снимок. Меняется только цвет поверхности. Рельеф и высота зданий сохраняются.',
        'Алматының ортофотосын жер бедерінің 3D моделіне түсіріңіз. Файл тек браузерде өңделеді. Бетті жаңартсаңыз, бастапқы кескін қайта шығады. Тек жер бетінің түсі өзгереді. Жер бедері мен ғимараттардың биіктігі сақталады.',
        'Legen Sie ein Orthofoto von Almaty über das 3D-Gelände. Die Datei bleibt im Browser. Beim Neuladen erscheint wieder das ursprüngliche Bild. Nur die Oberflächenfarben ändern sich. Gelände und Gebäudehöhen bleiben erhalten.',
      ],
    'GeoTIFF 要求': [
      'GeoTIFF requirements',
      'Требования к GeoTIFF',
      'GeoTIFF талаптары',
      'Anforderungen an GeoTIFF',
    ],
    '北向上、WGS 84 / UTM 43N（EPSG:32643）、8 位 RGB 或 RGBA。单幅不超过 6,400 万像素，三维纹理长边最高 4,096 像素。':
      [
        'North up, WGS 84 / UTM 43N (EPSG:32643), 8-bit RGB or RGBA. Up to 64 megapixels per image. The longer side of the 3D texture is limited to 4,096 pixels.',
        'Север вверху, WGS 84 / UTM 43N (EPSG:32643), 8-битный RGB или RGBA. До 64 Мп на снимок. Длинная сторона 3D-текстуры ограничена 4 096 пикселями.',
        'Солтүстік жоғарыда, WGS 84 / UTM 43N (EPSG:32643), 8 биттік RGB немесе RGBA. Бір кескін 64 мегапиксельден, ал 3D текстурасының ұзын жағы 4 096 пиксельден аспауы керек.',
        'Norden oben, WGS 84 / UTM 43N (EPSG:32643), 8-Bit-RGB oder -RGBA. Maximal 64 Megapixel pro Bild. Die längere Seite der 3D-Textur ist auf 4.096 Pixel begrenzt.',
      ],
    '选择 .tif 或 .tiff 文件': [
      'Choose a .tif or .tiff file',
      'Выбрать файл .tif или .tiff',
      '.tif немесе .tiff файлын таңдау',
      'Datei im Format .tif oder .tiff wählen',
    ],
    试用内置山径影像: [
      'Try the built-in trail image',
      'Пример со снимком горной тропы',
      'Тау соқпағының дайын суретін көру',
      'Mit dem Bild des Bergpfads testen',
    ],
    已恢复原始影像: [
      'Original imagery restored',
      'Исходные снимки восстановлены',
      'Бастапқы кескін қалпына келтірілді',
      'Originalbild wiederhergestellt',
    ],
    飞行与探索: ['Explore by air', 'Полёт и обзор', 'Ұшу және шолу', 'Fliegen und Erkunden'],
    '环绕 / 改变俯仰': ['Orbit / tilt', 'Вращать / наклонять', 'Айналдыру / еңкейту', 'Drehen / Neigen'],
    左键拖动: ['Left drag', 'Зажать ЛКМ и тянуть', 'Сол жақ түймемен сүйреу', 'Mit links ziehen'],
    平移地图: ['Pan map', 'Двигать карту', 'Картаны жылжыту', 'Karte verschieben'],
    右键拖动: ['Right drag', 'Зажать ПКМ и тянуть', 'Оң жақ түймемен сүйреу', 'Mit rechts ziehen'],
    '推近 / 拉远': ['Zoom in / out', 'Менять масштаб', 'Жақындату / алыстату', 'Zoomen'],
    滚轮或双指: [
      'Scroll or pinch',
      'Колесо или два пальца',
      'Дөңгелек не екі саусақ',
      'Mausrad oder zwei Finger',
    ],
    移动观察点: ['Move viewpoint', 'Перемещаться', 'Көру нүктесін жылжыту', 'Standpunkt bewegen'],
    '上升 / 下降': ['Ascend / descend', 'Вверх / вниз', 'Жоғары / төмен', 'Steigen / Sinken'],
    改变方向: ['Look around', 'Повернуть камеру', 'Бағытты өзгерту', 'Blickrichtung ändern'],
    方向键: ['Arrow keys', 'Стрелки', 'Бағыт пернелері', 'Pfeiltasten'],
    加速: ['Speed up', 'Ускориться', 'Жылдамдату', 'Beschleunigen'],
    播放或暂停巡游: [
      'Start / pause tour',
      'Запуск / пауза тура',
      'Саяхатты бастау / кідірту',
      'Tour starten / pausieren',
    ],
    空格: ['Space', 'Пробел', 'Бос орын', 'Leertaste'],
    恢复初始视角: ['Reset view', 'Исходный вид', 'Бастапқы көрініс', 'Ansicht zurücksetzen'],
    '单击建筑查看高度来源，双击地面飞到该处。单击小地图快速移动，点击下方坐标可输入经纬度，点击上方方位尺可转向正北。':
      [
        'Click a building to see how its height was determined. Double-click the ground to fly there. Click the minimap to jump to a location, the coordinates below it to enter latitude and longitude, or the compass above to face north.',
        'Нажмите на здание, чтобы узнать источник данных о высоте. Дважды щёлкните по земле, чтобы перелететь в эту точку. На мини-карте можно быстро сменить место, под ней ввести широту и долготу, а нажатие на компас вверху развернёт камеру на север.',
        'Биіктігі қалай анықталғанын көру үшін ғимаратты басыңыз. Қалаған жерге ұшу үшін оны екі рет басыңыз. Шағын картадан басқа орынды таңдай аласыз. Ендік пен бойлықты енгізу үшін оның астындағы координаттарды, ал солтүстікке бұрылу үшін жоғарғы компасты басыңыз.',
        'Ein Klick auf ein Gebäude zeigt, woher die Höhenangabe stammt. Ein Doppelklick auf den Boden führt dorthin. Auf der Minikarte wechseln Sie den Ort. Klicken Sie auf die Koordinaten darunter, um Breite und Länge einzugeben, oder oben auf den Kompass, um nach Norden zu blicken.',
      ],
    '手机上单指旋转，双指平移或缩放。进入航拍实景后，单指即可平移。': [
      'On a phone, use one finger to rotate and two to pan or zoom. In the aerial image, pan with one finger.',
      'На телефоне поворачивайте карту одним пальцем, перемещайте и масштабируйте двумя. Для перемещения по аэроснимку достаточно одного пальца.',
      'Телефонда картаны бір саусақпен бұрыңыз, екі саусақпен жылжытыңыз немесе масштабын өзгертіңіз. Әуе түсірілімін бір саусақпен жылжытуға болады.',
      'Auf dem Smartphone drehen Sie die Ansicht mit einem Finger. Mit zwei Fingern verschieben oder zoomen Sie. Das Luftbild lässt sich mit einem Finger verschieben.',
    ],
    '点击量尺逐点测量水平距离，可导出 WGS84 格式的 GeoJSON 折线。': [
      'Select the ruler, then mark points to measure horizontal distance. Export the line as GeoJSON in WGS 84.',
      'Выберите линейку и отмечайте точки для измерения расстояния по горизонтали. Линию можно сохранить в формате GeoJSON с координатами WGS 84.',
      'Көлденең қашықтықты өлшеу үшін сызғышты таңдап, нүктелерді белгілеңіз. Сызықты WGS 84 координаттарымен GeoJSON форматында сақтауға болады.',
      'Wählen Sie das Lineal und setzen Sie Punkte, um die horizontale Entfernung zu messen. Die Linie lässt sich als GeoJSON in WGS 84 exportieren.',
    ],
    数据与精度: ['Data & accuracy', 'Данные и точность', 'Деректер мен дәлдік', 'Daten & Genauigkeit'],
    覆盖范围: ['Coverage', 'Охват', 'Қамту аумағы', 'Abdeckung'],
    '地形范围约 76.8 × 76.8 km。建筑集中在主城区，部分郊区和山区仅有地形与卫星影像。场景使用 WGS 84 / UTM 43N（EPSG:32643）米制坐标。小地图与方位尺以格网北为准。':
      [
        'The terrain covers about 76.8 × 76.8 km. Most buildings are in the urban core. Some outlying and mountain areas show only terrain and satellite imagery. The scene uses metres in WGS 84 / UTM 43N (EPSG:32643). The minimap and compass use grid north.',
        'Модель рельефа охватывает около 76,8 × 76,8 км. Большинство зданий находится в центральной части города. В некоторых пригородах и горах показаны только рельеф и спутниковые снимки. Координаты указаны в метрах в системе WGS 84 / UTM 43N (EPSG:32643). Мини-карта и компас ориентированы на север координатной сетки.',
        'Жер бедері шамамен 76,8 × 76,8 км аумақты қамтиды. Ғимараттардың көбі қала орталығында орналасқан. Қала шеті мен таулы аймақтардың кей бөліктерінде тек жер бедері мен спутниктік кескіндер көрсетілген. Координаттар WGS 84 / UTM 43N (EPSG:32643) жүйесінде метрмен берілген. Шағын карта мен компас координаттық тордың солтүстігіне бағытталған.',
        'Das Gelände umfasst etwa 76,8 × 76,8 km. Die meisten Gebäude liegen im Stadtkern. In Teilen des Umlands und der Berge sind nur Gelände und Satellitenbilder zu sehen. Die Szene verwendet Meterkoordinaten in WGS 84 / UTM 43N (EPSG:32643). Minikarte und Kompass beziehen sich auf Gitternord.',
      ],
    建筑与路网: ['Buildings and roads', 'Здания и дороги', 'Ғимараттар мен жолдар', 'Gebäude und Wegenetz'],
    '，ODbL 1.0。来源为': [
      ', ODbL 1.0. Data from',
      ', ODbL 1.0. Данные от',
      ', ODbL 1.0. Дереккөз ·',
      ', ODbL 1.0. Daten von',
    ],
    '2026-12-12 哈萨克斯坦数据。经裁选和简化，包含 {0} 条建筑及构件记录，{1} 段道路与路径。': [
      '· Kazakhstan, 12 December 2026. After clipping and simplification, the model contains {0} building and building-part records and {1} road and path segments.',
      '· Казахстан, 12 декабря 2026 г. После обрезки и упрощения в модели осталось {0} записей о зданиях и их частях и {1} участков дорог и троп.',
      '· Қазақстан, 2026 жылғы 12 желтоқсан. Іріктеу мен ықшамдаудан кейін модельге ғимараттар мен олардың бөліктері туралы {0} жазба және жолдар мен соқпақтардың {1} бөлігі енгізілді.',
      '· Kasachstan, 12. Dezember 2026. Nach Zuschnitt und Vereinfachung enthält das Modell {0} Einträge zu Gebäuden und Gebäudeteilen sowie {1} Straßen- und Wegabschnitte.',
    ],
    '{0} 条有高度标签，{1} 条按楼层换算，{2} 条基于用途与面积估算。立面、材质、树冠、光照、车辆及地标细部为模拟。部分地标用独立近似模型替换。':
      [
        '{0} records include height tags. Heights for {1} records come from floor counts and {2} are estimated from use and footprint area. Façades, materials, tree canopies, lighting, vehicles and landmark details are simulated. Some landmarks use custom approximate models.',
        'Высота указана в {0} записях. В {1} случаях она рассчитана по этажности, в {2} оценена по назначению и площади застройки. Фасады, материалы, кроны деревьев, освещение, автомобили и детали достопримечательностей смоделированы. Для некоторых объектов созданы отдельные приближённые модели.',
        '{0} жазбада биіктік көрсетілген. {1} жазбада биіктік қабат саны бойынша есептелген, ал {2} жазбада ғимараттың мақсаты мен табан ауданы бойынша бағаланған. Қасбеттер, материалдар, ағаштың ұшар басы, жарық, көліктер және көрікті орындардың бөлшектері модельденген. Кейбір нысандарға жеке жуық модельдер жасалған.',
        '{0} Einträge enthalten eine Höhenangabe. Bei {1} wurde die Höhe aus der Geschosszahl berechnet, bei {2} anhand von Nutzung und Grundfläche geschätzt. Fassaden, Materialien, Baumkronen, Licht, Fahrzeuge und Details der Sehenswürdigkeiten sind simuliert. Für einige Bauwerke gibt es eigene vereinfachte Modelle.',
      ],
    地形和卫星影像: [
      'Terrain and satellite imagery',
      'Рельеф и спутниковые снимки',
      'Жер бедері мен спутниктік кескіндер',
      'Gelände und Satellitenbilder',
    ],
    '数字表面模型，约 30 m 栅格，EGM2008 高程。市区经平滑处理。Sentinel-2C L2A 真彩色，2025-07-23，主区域源像元 10 m，外围缩采样至 30 m。视距与画质会影响显示细节。':
      [
        'digital surface model with a grid spacing of about 30 m and elevations referenced to EGM2008. The urban surface has been smoothed. Sentinel-2C L2A true-colour imagery from 23 July 2025 uses 10 m source pixels in the main area and is resampled to 30 m at the edges. Visible detail depends on viewing distance and graphics settings.',
        '· Цифровая модель поверхности с шагом около 30 м. Высоты отсчитываются от геоида EGM2008. В городе поверхность сглажена. Снимки Sentinel-2C L2A в естественных цветах от 23 июля 2025 г. имеют исходный пиксель 10 м в основной зоне. На периферии разрешение снижено до 30 м. Детализация зависит от расстояния и настроек графики.',
        '· Сандық бет моделінің тор қадамы шамамен 30 м. Биіктіктер EGM2008 геоидынан есептелген. Қаладағы бет тегістелген. 2025 жылғы 23 шілдедегі Sentinel-2C L2A кескіндері табиғи түсте берілген. Негізгі аумақта бастапқы пиксель өлшемі 10 м, шеткі аймақтарда 30 м-ге дейін ірілендірілген. Көріністің егжей-тегжейі қашықтық пен графика параметрлеріне байланысты.',
        '· Digitales Oberflächenmodell mit rund 30 m Rasterweite und Höhenbezug EGM2008. Im Stadtgebiet ist die Oberfläche geglättet. Die Echtfarbbilder von Sentinel-2C L2A vom 23. Juli 2025 haben im Kerngebiet 10 m große Quellpixel. In den Randbereichen wurden sie auf 30 m umgerechnet. Sichtbare Details hängen von Betrachtungsabstand und Grafikeinstellungen ab.',
      ],
    无人机正射影像: ['Drone orthophoto', 'Ортофото с дрона', 'Дрон ортофотосы', 'Drohnen-Orthofoto'],
    '© KazAlpineClub / Viktor Kho，2025-07-15，': [
      '© KazAlpineClub / Viktor Kho, 15 July 2025, ',
      '© KazAlpineClub / Viktor Kho, 15 июля 2025 г., ',
      '© KazAlpineClub / Viktor Kho, 2025 жылғы 15 шілде, ',
      '© KazAlpineClub / Viktor Kho, 15. Juli 2025, ',
    ],
    '，': [', ', ', ', ', ', ', '],
    '。保留原始采样间距约 1.36 cm/px，裁切、压缩为 7,500 × 5,560 像素，仅覆盖山径局部。黑色为无影像区域。':
      [
        '. The image retains a ground sampling distance of about 1.36 cm per pixel. It is cropped to 7,500 × 5,560 pixels and compressed. It covers only a short section of mountain trail. Black areas have no imagery.',
        '. Сохранён исходный шаг съёмки около 1,36 см на пиксель. Снимок обрезан до 7 500 × 5 560 пикселей и сжат. Он охватывает лишь небольшой участок горной тропы. Чёрным отмечены области без данных.',
        '. Жер бетіндегі бастапқы пиксель өлшемі шамамен 1,36 см болып сақталған. Сурет 7 500 × 5 560 пиксельге дейін қиылып, сығылған. Ол тау соқпағының шағын бөлігін ғана қамтиды. Қара аймақтарда кескін жоқ.',
        '. Die ursprüngliche Bodenabtastung von etwa 1,36 cm pro Pixel bleibt erhalten. Das Bild wurde auf 7.500 × 5.560 Pixel zugeschnitten und komprimiert. Es zeigt nur einen kurzen Abschnitt des Bergpfads. Schwarze Flächen enthalten keine Bilddaten.',
      ],
    '像元尺寸不代表定位精度。': [
      'Pixel size does not establish positional accuracy.',
      'Размер пикселя не определяет точность координат.',
      'Пиксель өлшемі координаттардың дәлдігін көрсетпейді.',
      'Die Pixelgröße allein sagt wenig über die Lagegenauigkeit aus.',
    ],
    '未做现场控制点或独立精度检核。量距采用投影平面，坐标与高程仅供探索和初步分析，不能用于工程放样、确权或导航。':
      [
        'Accuracy has not been checked independently or against ground control points. Distances are measured on the projected plane. Coordinates and elevations are for exploration and preliminary analysis only. Do not use them for construction layout, property boundaries or navigation.',
        'Полевые контрольные точки и независимая проверка точности не использовались. Расстояния измеряются в плоскости проекции. Координаты и высоты подходят только для ознакомления и предварительного анализа. Не используйте их для разбивочных работ, установления границ собственности или навигации.',
        'Дәлдік жердегі бақылау нүктелері бойынша да, тәуелсіз тексеру арқылы да расталмаған. Қашықтық проекция жазықтығында өлшенеді. Координаттар мен биіктіктер тек танысуға және алдын ала талдауға арналған. Оларды құрылыс нүктелерін жерге түсіру, меншік шекараларын белгілеу немесе навигация үшін қолданбаңыз.',
        'Die Genauigkeit wurde weder anhand von Kontrollpunkten vor Ort noch unabhängig geprüft. Entfernungen werden in der Projektionsebene gemessen. Koordinaten und Höhen dienen nur zur Erkundung und ersten Analyse. Sie eignen sich weder für Bauabsteckungen noch für die Festlegung von Grundstücksgrenzen oder die Navigation.',
      ],
    阿拉木图: ['Almaty', 'Алматы', 'Алматы', 'Almaty'],
    可交互的阿拉木图三维地图: [
      'Interactive 3D map of Almaty',
      'Интерактивная 3D-карта Алматы',
      'Алматының интерактивті 3D картасы',
      'Interaktive 3D-Karte von Almaty',
    ],
    日间: ['Daylight', 'День', 'Күндіз', 'Tag'],
    日落: ['Sunset', 'Закат', 'Күннің батуы', 'Sonnenuntergang'],
    夜景: ['Night', 'Ночь', 'Түн', 'Nacht'],
    操作指南: ['Controls', 'Управление', 'Басқару', 'Steuerung'],
    全屏: ['Full screen', 'Во весь экран', 'Толық экран', 'Vollbild'],
    '方位 · 点击朝北': [
      'Compass · Face north',
      'Компас · Повернуть на север',
      'Құбылнама · Солтүстікке бұрылу',
      'Kompass · Nach Norden ausrichten',
    ],
    图层与画质: ['Layers & quality', 'Слои и качество', 'Қабаттар мен сапа', 'Ebenen & Qualität'],
    测量距离: ['Measure distance', 'Измерить расстояние', 'Қашықтықты өлшеу', 'Entfernung messen'],
    导出画面: ['Save image', 'Сохранить снимок', 'Кескінді сақтау', 'Bild speichern'],
    切换俯视: [
      'Toggle overhead view',
      'Переключить вид сверху',
      'Үстінен қарау режимі',
      'Draufsicht umschalten',
    ],
    回到市中心: [
      'Return to the city centre',
      'К центру города',
      'Қала орталығына оралу',
      'Zurück ins Zentrum',
    ],
    放大: ['Zoom in', 'Приблизить', 'Жақындату', 'Vergrößern'],
    缩小: ['Zoom out', 'Отдалить', 'Алыстату', 'Verkleinern'],
    点击小地图移动视角: [
      'Click the map to move',
      'Нажмите на мини-карту для перехода',
      'Орын ауыстыру үшін шағын картаны басыңыз',
      'Zum Navigieren auf die Minikarte klicken',
    ],
    输入经纬度定位: [
      'Go to coordinates',
      'Перейти к координатам',
      'Координаталар бойынша өту',
      'Koordinaten eingeben',
    ],
    返回三维场景: ['Return to 3D', 'Вернуться в 3D', '3D көрінісіне оралу', 'Zurück zur 3D-Ansicht'],
    自动飞行: ['Guided flight', 'Автополёт', 'Автоматты ұшу', 'Automatischer Flug'],
    '自动飞行 · 空格': [
      'Guided flight · Space',
      'Автополёт · Пробел',
      'Автоматты ұшу · Бос орын',
      'Automatischer Flug · Leertaste',
    ],
    巡游: ['Tour', 'Тур', 'Саяхат', 'Tour'],
    暂停: ['Pause', 'Пауза', 'Үзіліс', 'Pause'],
    暂停巡游: ['Pause tour', 'Приостановить тур', 'Саяхатты кідірту', 'Tour anhalten'],
    开启巡游: ['Start tour', 'Начать тур', 'Саяхатты бастау', 'Tour starten'],
    市中心: ['City centre', 'Центр города', 'Қала орталығы', 'Zentrum'],
    共和国广场: ['Republic Square', 'Площадь Республики', 'Республика алаңы', 'Platz der Republik'],
    升天大教堂: [
      'Ascension Cathedral',
      'Вознесенский собор',
      'Вознесенск соборы',
      'Christi-Himmelfahrts-Kathedrale',
    ],
    阔克托别山: ['Kök Töbe', 'Кок-Тобе', 'Көктөбе', 'Kök Töbe'],
    大阿拉木图湖: [
      'Big Almaty Lake',
      'Большое Алматинское озеро',
      'Үлкен Алматы көлі',
      'Großer Almatiner See',
    ],
    航拍实景: ['Drone view', 'Аэросъёмка', 'Әуеден көрініс', 'Luftbild'],
    林间山径: ['Kazachka trail', 'Тропа в Казачке', 'Казачка соқпағы', 'Kasatschka-Pfad'],
    哈萨克斯坦酒店: [
      'Hotel Kazakhstan',
      'Гостиница «Казахстан»',
      '«Қазақстан» қонақүйі',
      'Hotel Kasachstan',
    ],
    共和国宫: ['Palace of the Republic', 'Дворец Республики', 'Республика сарайы', 'Palast der Republik'],
    天山北麓: ['Ile Alatau · Tian Shan', 'Заилийский Алатау', 'Іле Алатауы', 'Ile-Alatau · Tian Shan'],
    麦迪奥冰场: ['Medeu ice rink', 'Каток «Медеу»', '«Медеу» мұз айдыны', 'Eisbahn Medeu'],
    阔克托别电视塔: [
      'Kök Töbe TV tower',
      'Телебашня Кок-Тобе',
      'Көктөбе телемұнарасы',
      'Fernsehturm Kök Töbe',
    ],
    '哈萨克斯坦酒店 · 冠顶': [
      'Hotel Kazakhstan · Crown',
      'Гостиница «Казахстан» · Корона',
      '«Қазақстан» қонақүйі · Тәж',
      'Hotel Kasachstan · Dachkrone',
    ],
    独立纪念碑: [
      'Independence Monument',
      'Монумент Независимости',
      'Тәуелсіздік монументі',
      'Unabhängigkeitsdenkmal',
    ],
    镜头海拔: ['Camera altitude', 'Высота камеры', 'Камера биіктігі', 'Kamerahöhe'],
    点击地图选取起点: [
      'Click to set the start point',
      'Укажите начальную точку',
      'Бастапқы нүктені таңдаңыз',
      'Startpunkt wählen',
    ],
    '按 Esc 结束测量': ['Esc to finish', 'Esc для выхода', 'Аяқтау үшін Esc', 'Esc zum Beenden'],
    撤销上一个点: [
      'Undo last point',
      'Удалить последнюю точку',
      'Соңғы нүктені жою',
      'Letzten Punkt entfernen',
    ],
    导出: ['Export', 'Экспорт', 'Экспорт', 'Export'],
    退出测量: ['Exit measurement', 'Закончить измерение', 'Өлшеуді аяқтау', 'Messung beenden'],
    建筑高度来源: ['Building heights', 'Высота зданий', 'Ғимарат биіктігі', 'Gebäudehöhen'],
    高度记录: ['Mapped', 'По карте', 'Картадан', 'Kartiert'],
    按层数换算: ['From floors', 'По этажам', 'Қабат саны', 'Geschosszahl'],
    估算: ['Estimated', 'Оценка', 'Болжам', 'Geschätzt'],
    载入本地地理数据: [
      'Loading local map data',
      'Загрузка локальных геоданных',
      'Жергілікті геодеректер жүктелуде',
      'Lokale Geodaten werden geladen',
    ],
    重新加载: ['Reload', 'Загрузить снова', 'Қайта жүктеу', 'Neu laden'],
    无法导出当前画面: [
      'Could not save this image',
      'Не удалось сохранить снимок',
      'Кескінді сақтау мүмкін болмады',
      'Bild konnte nicht gespeichert werden',
    ],
    '画面已导出  ·  {0} × {1}': [
      'Image saved · {0} × {1}',
      'Снимок сохранён · {0} × {1}',
      'Кескін сақталды · {0} × {1}',
      'Bild gespeichert · {0} × {1}',
    ],
    正在读取卫星影像: [
      'Loading satellite imagery',
      'Загрузка спутниковых снимков',
      'Спутниктік суреттер жүктелуде',
      'Satellitenbilder werden geladen',
    ],
    正在构建天山地形: [
      'Building the Tian Shan terrain',
      'Построение рельефа Тянь-Шаня',
      'Тянь-Шань бедері жасалып жатыр',
      'Das Relief des Tian Shan entsteht',
    ],
    正在载入建筑和路网: [
      'Loading buildings and roads',
      'Загрузка зданий и дорог',
      'Ғимараттар мен жолдар жүктелуде',
      'Gebäude und Straßen werden geladen',
    ],
    正在绘制市中心: [
      'Rendering the city centre',
      'Отрисовка центра города',
      'Қала орталығы бейнеленуде',
      'Das Stadtzentrum wird gerendert',
    ],
    '三维显示未启动。请用支持 WebGL 2 的浏览器打开。': [
      '3D could not start. Use a browser with WebGL 2 support.',
      'Не удалось запустить 3D. Откройте в браузере с поддержкой WebGL 2.',
      '3D іске қосылмады. WebGL 2 қолдайтын браузерде ашыңыз.',
      'Die 3D-Ansicht konnte nicht starten. Bitte einen Browser mit WebGL 2 verwenden.',
    ],
    '需要 EPSG:32643 投影的 GeoTIFF。': [
      'The GeoTIFF must use EPSG:32643.',
      'Требуется GeoTIFF в проекции EPSG:32643.',
      'EPSG:32643 проекциясындағы GeoTIFF қажет.',
      'Das GeoTIFF muss EPSG:32643 verwenden.',
    ],
    '请使用已纠正为北向上的影像。': [
      'Please rotate the image to north-up first.',
      'Сначала разверните изображение севером вверх.',
      'Алдымен кескінді солтүстігі жоғары қарайтындай етіп бұрыңыз.',
      'Bitte das Bild zuerst nach Norden ausrichten.',
    ],
    '当前仅支持北向上的正射影像。': [
      'Only north-up orthophotos are supported.',
      'Поддерживаются только ортофото с севером вверху.',
      'Солтүстігі жоғары қараған ортофотолар ғана қабылданады.',
      'Nur eingenordete Orthofotos werden unterstützt.',
    ],
    '影像中心超出可探索范围。': [
      'The centre of the image is outside the scene.',
      'Центр снимка находится за пределами сцены.',
      'Кескін ортасы көрініс аумағынан тыс.',
      'Die Bildmitte liegt außerhalb der Szene.',
    ],
    '影像过大，请先裁切到 6,400 万像素和 256 MB 以内。': [
      'Crop the image to at most 64 megapixels and 256 MB.',
      'Обрежьте снимок до 64 Мп и 256 МБ или меньше.',
      'Кескінді 64 мегапиксель мен 256 МБ-тан аспайтындай етіп қиып алыңыз.',
      'Bitte auf maximal 64 Megapixel und 256 MB zuschneiden.',
    ],
    '请使用 8 位的彩色正射影像。': [
      'Use an 8-bit colour orthophoto.',
      'Выберите цветное 8-битное ортофото.',
      '8 биттік түрлі түсті ортофото таңдаңыз.',
      'Bitte ein farbiges 8-Bit-Orthofoto verwenden.',
    ],
    '未能识别 RGB 通道。': [
      'RGB channels not found.',
      'Каналы RGB не найдены.',
      'RGB арналары табылмады.',
      'RGB-Kanäle nicht gefunden.',
    ],
    '正在读取影像…': ['Reading image…', 'Чтение снимка…', 'Кескін оқылуда…', 'Bild wird gelesen…'],
    '未能导入。': [
      'Import failed. ',
      'Не удалось импортировать. ',
      'Импорт орындалмады. ',
      'Import fehlgeschlagen. ',
    ],
    '本地影像 · Copernicus': [
      'Local imagery · Copernicus',
      'Местный снимок · Copernicus',
      'Жергілікті кескін · Copernicus',
      'Lokales Bild · Copernicus',
    ],
    '已定位正射影像 · 可旋转查看地形': [
      'Orthophoto centred · Rotate to see the terrain',
      'Ортофото по центру · Вращайте для просмотра рельефа',
      'Ортофото ортаға келтірілді · Жер бедерін көру үшін бұрыңыз',
      'Orthofoto zentriert · Zum Erkunden drehen',
    ],
    请点击地表选点: [
      'Select a point on the ground',
      'Выберите точку на поверхности',
      'Жер бетіндегі нүктені таңдаңыз',
      'Punkt auf der Oberfläche wählen',
    ],
    请在航拍范围内选点: [
      'Select a point inside the aerial image',
      'Выберите точку в пределах снимка',
      'Әуесурет ішіндегі нүктені таңдаңыз',
      'Punkt im Luftbild wählen',
    ],
    地图高度记录: ['Map height tag', 'Отметка на карте', 'Картадағы биіктік', 'Höhenangabe der Karte'],
    按楼层数换算: ['Floor count', 'Число этажей', 'Қабат саны', 'Geschosszahl'],
    按用途与面积估算: ['Use and area', 'Назначение и площадь', 'Мақсаты мен ауданы', 'Nutzung und Fläche'],
    标注高度: ['Mapped height', 'Указанная высота', 'Картадағы биіктік', 'Kartierte Höhe'],
    估算高度: ['Estimated height', 'Оценка высоты', 'Болжамды биіктік', 'Geschätzte Höhe'],
    建筑构件: ['Building part', 'Часть здания', 'Ғимарат бөлігі', 'Gebäudeteil'],
    建筑信息: ['Building details', 'Сведения о здании', 'Ғимарат туралы', 'Gebäudedaten'],
    地面模型高程: [
      'Model ground elevation',
      'Высота земли в модели',
      'Модельдегі жер биіктігі',
      'Geländehöhe im Modell',
    ],
    '约 {0} m': ['≈ {0} m', '≈ {0} m', '≈ {0} m', '≈ {0} m'],
    高度来源: ['Height source', 'Источник высоты', 'Биіктік дереккөзі', 'Höhenquelle'],
    '高度以当地模型地面为基准。建筑构件可能只占整栋楼的一部分。': [
      'Height is relative to the local model ground. The selected part may cover only a portion of the building.',
      'Высота отсчитывается от поверхности модели. Выбранная часть может занимать лишь часть здания.',
      'Биіктік модельдің жер бетінен есептеледі. Таңдалған бөлік бүкіл ғимаратты қамтымауы мүмкін.',
      'Die Höhe bezieht sich auf das lokale Gelände im Modell. Das ausgewählte Bauteil kann nur einen Teil des Gebäudes abdecken.',
    ],
    '查看 OSM 原始要素': [
      'View feature on OpenStreetMap',
      'Открыть объект в OpenStreetMap',
      'Нысанды OpenStreetMap-та көру',
      'Objekt in OpenStreetMap ansehen',
    ],
    围绕此处观察: ['Focus here', 'В центр экрана', 'Осы жерді ортаға келтіру', 'Hier zentrieren'],
    '水平距离  {0}': [
      'Horizontal distance  {0}',
      'По горизонтали  {0}',
      'Көлденең қашықтық  {0}',
      'Horizontale Distanz  {0}',
    ],
    继续点击添加测点: [
      'Click to add another point',
      'Добавьте следующую точку',
      'Келесі нүктені қосыңыз',
      'Weiteren Punkt hinzufügen',
    ],
    按正射影像像素比例量算: [
      'Based on orthophoto scale',
      'По масштабу ортофото',
      'Ортофото масштабы бойынша',
      'Nach Orthofotomaßstab',
    ],
    '按地表投影量算 · Esc 结束': [
      'Grid distance · Esc to finish',
      'По проекции · Esc для выхода',
      'Проекция бойынша · Esc',
      'Plandistanz · Esc beendet',
    ],
    '{0} 个测点 · 正射量算': [
      'Points: {0} · Orthophoto',
      'Точек: {0} · Ортофото',
      'Нүкте саны: {0} · Ортофото',
      'Punkte: {0} · Orthofoto',
    ],
    '首尾高差约 {0} m · {1} 点': [
      'Δh ≈ {0} m · Points: {1}',
      'Δh ≈ {0} m · Точек: {1}',
      'Δh ≈ {0} m · Нүкте саны: {1}',
      'Δh ≈ {0} m · Punkte: {1}',
    ],
    关闭: ['Close', 'Закрыть', 'Жабу', 'Schließen'],
    三维建筑: ['3D buildings', '3D-здания', '3D ғимараттар', '3D-Gebäude'],
    树木: ['Trees', 'Деревья', 'Ағаштар', 'Bäume'],
    道路与公园: ['Roads and parks', 'Дороги и парки', 'Жолдар мен саябақтар', 'Straßen und Parks'],
    模拟车流: ['Simulated traffic', 'Модель движения', 'Көлік қозғалысын модельдеу', 'Simulierter Verkehr'],
    地标名称: ['Landmark labels', 'Названия объектов', 'Нысан атаулары', 'Ortsnamen'],
    '100 m 参考网格': ['100 m grid', 'Сетка 100 м', '100 м тор', '100-m-Raster'],
    城市模型: ['City', 'Город', 'Қала', 'Stadt'],
    卫星影像: ['Satellite', 'Спутник', 'Спутник', 'Satellit'],
    楼高来源: ['Heights', 'Высоты', 'Биіктік', 'Höhen'],
    画布尺寸: ['Resolution', 'Разрешение', 'Ажыратымдылық', 'Auflösung'],
    流畅: ['Smooth', 'Быстро', 'Жылдам', 'Flüssig'],
    高清: ['HD', 'HD', 'HD', 'HD'],
    超清: ['Ultra', 'Ультра', 'Ультра', 'Ultra'],
    '兼容模式 · 交互时自动降低绘制分辨率': [
      'Compatibility mode · Reduced resolution while moving',
      'Режим совместимости · При движении разрешение снижается',
      'Үйлесімділік режимі · Қозғалыс кезінде ажыратымдылық төмендейді',
      'Kompatibilitätsmodus · Reduzierte Auflösung bei Bewegung',
    ],
    'WebGL 2 · 硬件加速模式': [
      'WebGL 2 · Hardware acceleration',
      'WebGL 2 · Аппаратное ускорение',
      'WebGL 2 · Аппараттық жеделдету',
      'WebGL 2 · Hardwarebeschleunigung',
    ],
    '本地正射影像 · GeoTIFF': [
      'Local orthophoto · GeoTIFF',
      'Локальное ортофото · GeoTIFF',
      'Жергілікті ортофото · GeoTIFF',
      'Lokales Orthofoto · GeoTIFF',
    ],
    数据说明: ['Data sources', 'Источники', 'Дереккөздер', 'Datenquellen'],
    正射影像比例尺: ['Orthophoto scale', 'Масштаб ортофото', 'Ортофото масштабы', 'Orthofotomaßstab'],
    '载入 7,500 × 5,560 像素航拍影像': [
      'Loading 7,500 × 5,560 aerial image',
      'Загрузка аэроснимка 7 500 × 5 560',
      '7 500 × 5 560 әуесуреті жүктелуде',
      'Luftbild mit 7.500 × 5.560 Pixeln wird geladen',
    ],
    坐标定位: [
      'Go to coordinates',
      'Поиск по координатам',
      'Координаталар бойынша іздеу',
      'Koordinatensuche',
    ],
    '当前观察中心 · WGS 84': [
      'View centre · WGS 84',
      'Центр вида · WGS 84',
      'Көрініс ортасы · WGS 84',
      'Bildmitte · WGS 84',
    ],
    '纬度 N': ['Latitude N', 'Широта N', 'Ендік N', 'Breite N'],
    '经度 E': ['Longitude E', 'Долгота E', 'Бойлық E', 'Länge E'],
    飞到此处: ['Fly here', 'Перелететь сюда', 'Осы жерге ұшу', 'Hierhin fliegen'],
    '当前中心 · UTM 43N': [
      'View centre · UTM 43N',
      'Центр вида · UTM 43N',
      'Көрініс ортасы · UTM 43N',
      'Bildmitte · UTM 43N',
    ],
    '地面模型高程约 {0} m。坐标显示位数仅供定位，精度取决于底图与地形数据。': [
      'Model ground elevation ≈ {0} m. Coordinate digits help locate a point. Accuracy depends on the source map and terrain.',
      'Высота поверхности модели ≈ {0} м. Цифры служат для поиска. Точность зависит от исходной карты и модели рельефа.',
      'Модельдегі жер биіктігі ≈ {0} м. Координаталар нүктені табуға көмектеседі. Дәлдік карта мен бедер деректеріне байланысты.',
      'Geländehöhe im Modell ≈ {0} m. Die Nachkommastellen erleichtern die Suche. Die Genauigkeit hängt von Karte und Gelände ab.',
    ],
    '请输入阿拉木图附近的经纬度。': [
      'Enter coordinates near Almaty.',
      'Введите координаты вблизи Алматы.',
      'Алматы маңындағы координаталарды енгізіңіз.',
      'Bitte Koordinaten in der Nähe von Almaty eingeben.',
    ],
    '这组坐标在可探索区域以外。': [
      'These coordinates are outside the scene.',
      'Координаты находятся за пределами сцены.',
      'Координаталар көрініс аумағынан тыс.',
      'Diese Koordinaten liegen außerhalb der Szene.',
    ],
    '当前浏览器不支持页面全屏，请用浏览器全屏模式。': [
      'Please use your browser’s full-screen mode.',
      'Включите полноэкранный режим браузера.',
      'Браузердің толық экран режимін қосыңыз.',
      'Bitte den Vollbildmodus des Browsers nutzen.',
    ],
    切换语言: ['Switch language', 'Выбрать язык', 'Тілді ауыстыру', 'Sprache wechseln'],
    天山: ['Tian Shan', 'Тянь-Шань', 'Тянь-Шань', 'Tian Shan'],
    叶森泰河: ['Esentai', 'Есентай', 'Есентай', 'Esentai'],
    模拟雪线: [
      'Simulated snowline',
      'Снеговая линия в модели',
      'Модельдегі қар шегі',
      'Simulierte Schneegrenze',
    ],
    '拖动滑块改变山上积雪的范围。': [
      'Move the slider to change the snow cover.',
      'Передвиньте ползунок, чтобы изменить снежный покров.',
      'Таудағы қар жамылғысын өзгерту үшін жүгірткіні жылжытыңыз.',
      'Verschiebe den Regler, um die Schneedecke zu verändern.',
    ],
    隐藏或显示界面: [
      'Hide or show interface',
      'Скрыть или показать интерфейс',
      'Интерфейсті жасыру не көрсету',
      'Bedienelemente ein- oder ausblenden',
    ],
    选择景点: ['Select a view', 'Выбор места', 'Орынды таңдау', 'Reiseziel auswählen'],
    沿河飞行: ['Follow the river', 'Вдоль реки', 'Өзен бойымен ұшу', 'Fluss folgen'],
    环湖飞行: ['Orbit the lake', 'Вокруг озера', 'Көлді айналып ұшу', 'See umrunden'],
    环绕雪峰: ['Orbit the summit', 'Вокруг вершины', 'Шыңды айналып ұшу', 'Gipfel umrunden'],
    结束飞行: ['End flight', 'Завершить полёт', 'Ұшуды аяқтау', 'Flug beenden'],
    '隐藏界面 · V': [
      'Hide controls · V',
      'Скрыть интерфейс · V',
      'Басқаруды жасыру · V',
      'Steuerung ausblenden · V',
    ],
    '显示界面 · V': [
      'Show controls · V',
      'Показать интерфейс · V',
      'Басқаруды көрсету · V',
      'Steuerung anzeigen · V',
    ],
    '在叶森泰河、大阿拉木图湖或天山视角，点击景点栏上方的按钮开始飞行。拖动地图或按 Esc 即可停止。': [
      'At the Esentai, Big Almaty Lake or Tian Shan, use the button above the destinations to fly. Drag the view or press Esc to stop.',
      'У Есентая, Большого Алматинского озера и в горах Тянь-Шаня кнопка над панелью мест запускает полёт. Перетащите карту или нажмите Esc, чтобы остановиться.',
      'Есентайда, Үлкен Алматы көлінде немесе Тянь-Шаньда ұшу үшін орындар тізімінің үстіндегі түймені басыңыз. Тоқтау үшін картаны жылжытыңыз немесе Esc пернесін басыңыз.',
      'Am Esentai, am Großen Almatiner See und im Tian Shan startet die Taste über den Zielen einen Flug. Ziehe die Karte oder drücke Esc, um ihn zu beenden.',
    ],
    '湖岸依据卫星影像估算。山体光影、雪线、河宽、水面与流速均为视觉模拟，不代表实时水文或气象状况。动态水面需启用 WebGL 2。':
      [
        'The shoreline is estimated from satellite imagery. Mountain lighting, snow cover, river widths, water surfaces and currents are simulated. They do not show live conditions. Animated water requires WebGL 2.',
        'Береговая линия озера оценена по спутниковым снимкам. Освещение гор, снеговая линия, ширина рек, поверхность воды и течение смоделированы. Они не отражают текущие условия. Для анимации воды требуется WebGL 2.',
        'Көл жағасы жерсеріктік суреттер бойынша бағаланды. Таудағы көлеңке мен жарық, қар шегі, өзен ені, су беті мен ағысы модельденген. Олар нақты уақыттағы жағдайды көрсетпейді. Су анимациясы үшін WebGL 2 қажет.',
        'Das Seeufer wurde aus Satellitendaten abgeleitet. Berglicht, Schneegrenze, Flussbreiten, Wasseroberflächen und Strömung sind simuliert. Sie zeigen keine aktuellen Verhältnisse. Bewegtes Wasser erfordert WebGL 2.',
      ],
    '阿拉木图与天山 · 3D': [
      'Almaty & the Tian Shan · 3D',
      'Алматы и Тянь-Шань · 3D',
      'Алматы мен Тянь-Шань · 3D',
      'Almaty und der Tian Shan · 3D',
    ],
    '请通过本地服务器打开网页，或使用离线版。': [
      'Start the local server or open the offline build.',
      'Запустите локальный сервер или откройте офлайн-версию.',
      'Жергілікті серверді іске қосыңыз немесе офлайн нұсқаны ашыңыз.',
      'Starte den lokalen Server oder öffne die Offlineversion.',
    ],
    '数据未能加载，请检查网络后重试。': [
      'Map data could not load. Check your connection and try again.',
      'Не удалось загрузить карту. Проверьте соединение и повторите попытку.',
      'Карта жүктелмеді. Интернет байланысын тексеріп, қайталап көріңіз.',
      'Kartendaten konnten nicht geladen werden. Prüfe deine Verbindung und versuche es erneut.',
    ],
    '航拍图加载失败，请重试。': [
      'Could not load the aerial image. Try again.',
      'Снимок не загрузился. Попробуйте ещё раз.',
      'Әуе суреті жүктелмеді. Қайталап көріңіз.',
      'Das Luftbild konnte nicht geladen werden. Bitte erneut versuchen.',
    ],
  };
  const codes = ['zh', 'en', 'ru', 'kk', 'de'];
  const symbols = ['中', 'EN', 'RU', 'ҚАЗ', 'DE'];
  const compact = {
    市中心: ['Centre', 'Центр', 'Орталық', 'Zentrum'],
    共和国广场: ['Republic Sq.', 'Площадь', 'Алаң', 'Platz'],
    升天大教堂: ['Cathedral', 'Собор', 'Собор', 'Kathedrale'],
    大阿拉木图湖: ['Big Almaty Lake', 'Озеро', 'Үлкен Алматы көлі', 'Bergsee'],
    航拍实景: ['Drone view', 'С дрона', 'Дрон', 'Luftbild'],
  };
  const root = document.getElementById('app');
  const selector = document.getElementById('lang');
  const code = document.getElementById('localeCode');
  const title = document.querySelector('title');
  const own = (list, key) => Object.prototype.hasOwnProperty.call(list, key);
  const original = new WeakMap();
  const templates = Object.keys(dictionary)
    .filter((k) => k.includes('{0}'))
    .map((k) => {
      let name = k
        .split(/\{\d+\}/)
        .map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('(.+?)');
      return [k, new RegExp('^' + name + '$')];
    });
  let index = 0;
  function tr(s, short = false) {
    if (s == null) return '';
    if (typeof s !== 'string') s = String(s);
    const key = String(s).trim();
    if (!key) return s;
    if (!index) return s;
    const i = index - 1;
    let result;
    if (short && own(compact, key)) result = compact[key][i];
    else if (own(dictionary, key)) result = dictionary[key][i];
    else if (key.startsWith('未能导入。')) result = dictionary['未能导入。'][i] + tr(key.slice(5));
    else {
      for (const [template, pattern] of templates) {
        const match = pattern.exec(key);
        if (!match) continue;
        result = dictionary[template][i].replace(/\{(\d+)\}/g, (_, k) => formatValue(match[Number(k) + 1]));
        break;
      }
    }
    if (result === undefined) return s;
    let start = s.indexOf(key);
    let prefix = s.slice(0, start),
      suffix = s.slice(start + key.length);
    if (key === '，') suffix = ' ';
    if (key.startsWith('。保留')) prefix = '';
    return prefix + result + suffix;
  }
  function formatValue(value) {
    if (index < 2) return value;
    const thousands = index === 4 ? '.' : '\u00a0';
    return value.replace(/\d[\d,]*(?:\.\d+)?/g, (x) =>
      x.replace(/\./g, '@').replace(/,/g, thousands).replace(/@/g, ','),
    );
  }
  window.tr = tr;
  window.almatySourceAttribute = (n, k) => original.get(n)?.[k]?.source || n.getAttribute(k);
  // Keep the complete destination names accessible on narrow cards.
  root.querySelectorAll('.loc').forEach((el) => {
    const label = el.querySelector('span')?.textContent.trim();
    if (label && own(dictionary, label)) {
      if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', label);
      if (!el.hasAttribute('title')) el.setAttribute('title', label);
    }
  });
  function bind(node, attr = '') {
    let curr = attr ? node.getAttribute(attr) : node.nodeValue;
    if (!curr) return;
    let record = original.get(node);
    let item = record?.[attr];
    if (!item || item.out !== curr) {
      if (!/[\u3400-\u9fff，。]/.test(curr) && !own(dictionary, curr.trim())) return;
      if (!record) {
        record = Object.create(null);
        original.set(node, record);
      }
      item = record[attr] = { source: curr, out: curr };
    }
    let out = tr(item.source, !attr && node.parentElement?.parentElement?.classList.contains('loc'));
    item.out = out;
    if (curr !== out) {
      if (attr) node.setAttribute(attr, out);
      else node.nodeValue = out;
    }
  }
  const attributes = ['aria-label', 'title', 'placeholder'];
  function scan(n) {
    if (n.nodeType === 3) {
      if (!['OPTION', 'TEXTAREA'].includes(n.parentElement?.tagName)) bind(n);
      return;
    }
    if (n.nodeType !== 1 || ['SCRIPT', 'STYLE', 'OPTION', 'TEXTAREA'].includes(n.tagName)) return;
    if (['filename', 'localeCode'].includes(n.id)) return;
    for (const attr of attributes) if (n.hasAttribute(attr)) bind(n, attr);
    for (let c = n.firstChild; c; c = c.nextSibling) scan(c);
  }
  function apply(next, save) {
    index = Math.max(0, codes.indexOf(next));
    let lang = codes[index];
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
    selector.value = lang;
    code.textContent = symbols[index];
    scan(root);
    scan(title);
    if (save)
      try {
        localStorage.setItem('almaty.language', lang);
      } catch {}
    window.dispatchEvent(new CustomEvent('almatylanguage', { detail: lang }));
  }
  const browserLanguage = navigator.language.split('-')[0];
  let start = codes.includes(browserLanguage) ? browserLanguage : 'en';
  try {
    start = localStorage.getItem('almaty.language') || start;
  } catch {}
  const requested = new URLSearchParams(location.search).get('lang');
  apply(codes.includes(requested) ? requested : start, false);

  const observer = new MutationObserver((changes) => {
    for (const m of changes) {
      if (m.type === 'attributes') bind(m.target, m.attributeName);
      else if (m.type === 'characterData') scan(m.target);
      else if (
        !['filename', 'localeCode', 'dots', 'route', 'coord', 'scale', 'elev', 'pix'].includes(m.target.id)
      ) {
        for (const n of m.addedNodes) if (n.isConnected) scan(n);
      }
    }
  });
  observer.observe(root, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: attributes,
  });
  selector.addEventListener('change', () => {
    apply(selector.value, true);
    selector.blur();
  });
})();
