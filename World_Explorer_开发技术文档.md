# World Explorer（全球全景探索地图）项目功能与开发技术文档（详细版）

> 本文档基于当前工作区代码整理，详细描述了应用的功能交互、数据模型、组件职责、外部 API 接口、核心地理算法、项目工程规范以及 Windows 本地重建与打包配置。

---

## 一、项目概述

- **项目名称**：`world-explorer`（应用标题：**全球全景探索地图 · World Explorer**）
- **项目定位**：基于 WebGL 地图引擎与 Electron 封装的跨平台桌面地理探索应用，集成了全球知名企业、顶尖高校、职业体育联赛（赛程/比分/阵容/积分榜/主客场航线对比）、实时气象雷达、昼夜晨昏线、地理测量、逆地理编码、地图右键自定义标点及地点收藏等功能。
- **核心技术栈**：
  - **前端框架**：React `^19.1.0` + TypeScript `^5.8.3` + Vite `^6.3.5`
  - **UI 与样式**：Tailwind CSS `^4.1.7`（`@tailwindcss/vite`）+ `lucide-react` `^0.511.0`
  - **地图引擎**：`maplibre-gl` `^5.5.0`
  - **地理数据解析**：`topojson-client` `^3.1.0`、`us-atlas` `^3.0.1`、`world-atlas` `^2.0.2`
  - **桌面端打包**：`electron` `^35.0.0` + `electron-builder` `^26.0.12`

---

## 二、核心数据模型（`src/types/map.ts`）

在重建项目时，建议先定义以下核心 TypeScript 类型：

1. **`BaseMapStyleId`（底图风格）**：
   `'3d-city' | 'street' | 'satellite' | 'dark'`
2. **`MapNetworkMode`（网络与地图源模式）**：
   `'global' | 'cn'`（全球原版 Bing / Esri / OpenFreeMap vs 国内高德极速瓦片）
3. **`LayerCategory`（10 大实体分类）**：
   `'company' | 'nba' | 'wnba' | 'nfl' | 'mlb' | 'nhl' | 'football' | 'cba' | 'csl' | 'university'`
4. **`OverlayLayersState`（17 项叠加图层开关）**：
   - **地理与环境层（7 项）**：`states`（州/国家边界）、`flags`（旗帜/首都标签）、`geoLines`（经纬参考线）、`terminator`（昼夜晨昏线）、`heatmap`（分布热力图）、`weatherRadar`（降水雷达）、`weatherCities`（全球城市天气）
   - **实体分类层（10 项）**：对应上述 `LayerCategory` 的布尔开关
5. **`MapEntity`（地图实体数据结构）**：
   - **标识与名称**：`id`、`nameZh`、`nameEn`、`shortName`
   - **分类**：`category`（`LayerCategory`）、`subCategory`
   - **地理位置**：`state`、`stateCode`、`city`、`lat`、`lng`、`venueOrHQ`（场馆或总部名称）
   - **详情**：`founded`（成立年份）、`highlight`（亮点标签）、`description`、`website?`、`color`（主题色）
6. **`StateInfo`（美国各州元数据）**：
   `fips`、`code`、`nameEn`、`nameZh`、`capital`、`capitalZh`、`lat`、`lng`
7. **`SavedPlace`（用户自定义收藏/标点地点）**：
   `id`、`name`、`subtitle`、`lat`、`lng`、`placeType?`、`note?`（备注）、`tags?`（标签数组）、`rating?`（评分）、`color?`（自定义标点颜色）
8. **`UserLocation`（用户定位结果）**：
   `lat`、`lng`、`accuracy?`、`source: 'gps' | 'ip'`、`city?`、`country?`
9. **`MeasureMode`（测量模式）**：
   `'off' | 'distance' | 'area'`
10. **`MapBounds`（地图当前视口边界）**：
    `north`、`south`、`east`、`west`

---

## 三、项目功能与组件职责详解

### 1. 主控与状态中心（`src/App.tsx`）

- **视图与图层状态**：管理 `baseStyle`（默认 `'3d-city'`）、`networkMode`（默认 `'global'`）、`overlays`（统一由右上角图层面板控制地标显隐，单一数据源）、`zoom`（默认 `2.0`）、`bearing`、`pitch`、`mapBounds` 及派生 `viewportEntities`。
- **交互状态**：管理 `selectedEntity`、`selectedState`、`searchedPlace`、`clickedPopup`、`matchupOpponent`、`activeMatchupId`、`measureMode`、`measurePoints`、`sidebarOpen`、`topRightPanel`（`'none' | 'scoreboard' | 'layers'`互斥展开）、`contextMenu`、`customMarkerCoords`。
- **智能联动与快捷键**：
  - 选中任意实体（搜索、赛程、附近推荐或收藏点击）时，若其所属分类图层未开启，自动开启 `overlays[entity.category]`。
  - 按 `Escape` 统一收起右上角面板、关闭右键菜单/自定义标点弹窗并退出测量模式。
  - 右上角「图层」按钮实时展示已开启的地标分类数量角标。
- **本地持久化（`localStorage`）**：
  - `world-explorer-network-mode`：网络与地图源模式（`global` / `cn`）
  - `world-explorer-base-style`：底图样式偏好
  - `world-explorer-overlays`：17 项叠加图层开关状态
  - `usa-map-favorites`：收藏的内置实体 ID 列表（`string[]`）
  - `usa-map-saved-places`：用户保存的地点与右键自定义标点列表（`SavedPlace[]`）
  - `usa-map-search-history`（位于 `SearchBar.tsx`）：最近搜索历史记录

### 2. 地图核心渲染（`src/components/UsaMap.tsx` & `src/map/`）

- **底图与双网络模式（`src/map/mapStyles.ts`）**：
  - `global` 模式：加载 ArcGIS / Bing / OpenFreeMap 4 套风格底图（含 3D 建筑白模）。
  - `cn` 模式：切换为国内高德极速瓦片，无需代理即可流畅加载。
- **多源矢量叠加与幂等重建（`src/map/syncMapLayers.ts`）**：
  - 监听 `style.load` 与 `idle`，在切换底图或网络模式后幂等重建所有自定义 Source 与 Layer。
  - 渲染 `us-atlas`（美国州界）与 `world-atlas`（全球国界）TopoJSON、大洲轮廓、全球首都/主要城市/港口、热力图、晨昏线多边形、RainViewer 雷达栅格层、自定义标点（支持 `SavedPlace.color`）及测量线面。
  - **点聚合（Clustering）**：对地标数据源启用 MapLibre 原生聚合（`cluster: true`、`clusterMaxZoom: 8.5`、`clusterRadius: 44`），低/中缩放级别显示聚合计数圆点，点击自动放大展开。
- **地图交互**：
  - **左键点击实体**：选中实体并在侧边栏展示详情，镜头飞跃至目标坐标。
  - **左键点击空白/建筑**：非测量模式下调用 `reverseLookupLocation` 查询地址、维基百科摘要、当地天气与时间，弹窗支持一键收藏为 `SavedPlace`。
  - **右键点击地图（`contextmenu`）**：触发 `onMapContextMenu`，弹出快捷操作菜单。
  - **测量模式**：点击地图逐点添加坐标，实时绘制折线（测距）或闭合多边形（测面积）。
  - **赛事对阵弧线**：选中球队某场赛程的对手时，调用 `createArcGeoJSON` 在两座城市球馆间绘制大圆弧线。

### 3. 搜索栏（`src/components/SearchBar.tsx`）

- **本地即时检索**：同时匹配内置 `MapEntity`、美国各州 `US_STATES`、全球首都 `WORLD_CAPITALS`、主要城市 `WORLD_MAJOR_CITIES` 及港口 `WORLD_PORTS`。
- **远程地名检索**：输入防抖后调用 `searchPlacesByKeyword`，支持搜全球任意城市、地标与街道。
- **全局快捷键**：支持 `Ctrl+K`（Mac 为 `Cmd+K`）与 `/`（非输入态）快速聚焦搜索框，按 `Escape` 收起下拉列表。
- **搜索历史**：持久化至 `localStorage`，支持单条点击直达与一键清空。

### 4. 图层控制面板（`src/components/LayerPanel.tsx`）

- **网络模式与底图切换**：支持「全球原版 / 国内极速（高德）」切换，以及 4 种底图样式卡片。
- **分类折叠与计数**：支持「底图样式」、「地理与气象图层（7 项）」与「企业、高校与体育地标（10 项）」独立点击标题栏收起/展开，并显示 `已选/总数` 计数徽章。
- **批量操作与重置**：支持按分组「全选 / 清空」，顶部提供「恢复默认」按钮一键重置底图与图层配置。

### 5. 地图右键菜单与自定义标点（`src/components/MapContextMenu.tsx`）

- **右键快捷菜单（`MapContextMenu`）**：基于鼠标坐标定位并做视口边界夹紧（clamp），支持点击外部或 `Escape` 关闭，提供 5 项快捷操作：
  1. **在此添加自定义标点**
  2. **从此处开始测距**
  3. **从此处开始测面积**
  4. **查看此处天气与地址**
  5. **复制经纬度**
- **自定义标点弹窗（`CustomMarkerModal`）**：支持输入标点名称、备注说明、逗号分隔标签及 5 种主题色，保存后写入 `savedPlaces` 并即时渲染在地图上。

### 6. 体育赛事中心（`ScoreboardPanel.tsx` / `TeamSeasonPanel.tsx` / `PlayerDetailModal.tsx`）

- **联赛赛程与积分榜（`ScoreboardPanel.tsx`）**：
  - 支持 NBA、国际足球（`football`）、NFL、NHL、WNBA、MLB 切换。
  - 两种视图：`scoreboard`（实时/近期比分）与 `standings`（分区排名），点击球队可定位到地图实体。
- **球队详情面板（`TeamSeasonPanel.tsx`）**：
  - 嵌入在左侧边栏中，包含 4 个子标签：`completed`（已结束比赛）、`upcoming`（即将开赛）、`roster`（球队阵容，支持关键词搜索与仅看伤病球员过滤）、`standings`（所在联赛排名）。
- **球员详情弹窗（`PlayerDetailModal.tsx`）**：
  - 展示球员基础信息、伤病状态、美元薪资格式化（`formatSalaryUsd`）及赛季技术统计（`fetchPlayerStats`）。

### 7. 左侧边栏与航线对比（`src/components/Sidebar.tsx` & `MatchupComparisonCard.tsx`）

- **实体详情视图**：展示名称、分类徽章、城市与州、场馆/总部、成立年份、实时天气（`fetchWeather`）、当地时区时间（`getStateLocalTime`）、附近实体推荐（`getNearbyEntities`）及同场馆共用实体（`getSharedVenueEntities`），完整适配深浅主题（`isDark`）。
- **主客场航线对比卡片（`MatchupComparisonCard.tsx`）**：选中赛程对手后，展示两地直线距离（`km`）、预计飞行时长、时差对比（`getTimezoneDiffText`）、双方当地实时天气及温差对比，支持点击切换至对手详情或清除航线。
- **当前视野地标与空状态引导**：
  - 未选中特定实体时，依据当前地图 `bounds` 动态统计并列出**当前视野地标**（折叠状态同步显示视野内数量）。
  - 当未开启任何地标图层时，展示轻量引导卡片支持一键打开图层面板。
- **热门区域快捷跳转与收藏管理**：集成 `HOTSPOT_REGIONS` 快速飞跃预设区域；收藏夹支持查看/编辑/删除 `SavedPlace`、JSON 导入/导出及开启收藏点串联路线（`showFavoritesRoute`）。

### 8. 地图控件与测量 HUD（`MapControls.tsx` & `MeasureHud.tsx`）

- **快捷大洲飞跃**：一键飞跃至「亚洲」、「欧洲」、「北美洲」或重置全球视角。
- **姿态与视图控制**：放大、缩小、重置正北方向（Bearing 归零）、切换 3D 俯仰角（Pitch）、定位当前位置（`onLocateUser`）。
- **测量 HUD（`MeasureHud.tsx`）**：
  - 实时显示总距离（自动切换 `m` / `km` / `mi`）、闭合多边形面积（自动切换 `m²` / 公顷 / `km²`）及周长。
  - 若已有用户定位，可计算测量点与当前位置的参考信息，支持「撤销上一点」、「清空」、「退出测量」。

---

## 四、外部 API 与服务层架构（`src/services/`）

所有外部数据均由前端直接请求公开接口，无需自建后端，且均内置了超时控制（`AbortController`）与降级策略：

| 服务文件 | 核心能力 | 外部 API / 数据源 | 容错与缓存策略 |
| --- | --- | --- | --- |
| `geocodeService.ts` | 关键词地名搜索 | 1. ArcGIS `findAddressCandidates` (`langCode=ZH`)<br>2. Photon (`photon.komoot.io/api`)<br>3. OSM Nominatim (`nominatim.openstreetmap.org/search`)<br>4. 中文维基百科 (`zh.wikipedia.org/w/api.php`) | 4.5s 超时；内存 `Map` 缓存；多源串联/回退 |
| `geocodeService.ts` | 点击逆地理编码 | 1. ArcGIS `reverseGeocode` / 高德逆地理（`cn` 模式）<br>2. OSM Nominatim `reverse`<br>3. Wikipedia REST v1 `page/summary` | 联合查询地名、建筑类型与简介摘要 |
| `sportsService.ts` | 球队赛程/比分/阵容/球员/排名 | ESPN 公开接口：<br>- `site.api.espn.com/apis/site/v2/sports/{path}/teams/{abbr}/schedule`<br>- `.../scoreboard`<br>- `.../injuries`<br>- `.../teams/{abbr}/roster`<br>- `site.web.api.espn.com/apis/common/v3/sports/{path}/athletes/{id}/overview`<br>- `site.api.espn.com/apis/v2/sports/{path}/standings` | 按 `LayerCategory` 与球队 ID 前缀自动映射联赛路径（如 `fb-laliga-` → `soccer/esp.1`） |
| `weatherService.ts` | 实时天气与全球城市气温 | Open-Meteo (`api.open-meteo.com/v1/forecast`) | 5 分钟 TTL 内存缓存；内置 WMO 天气代码转中文与 Emoji |
| `weatherService.ts` | 实时降水雷达瓦片 | RainViewer (`api.rainviewer.com/public/weather-maps.json`) | 动态拼接 `tilecache.rainviewer.com` 最新雷达帧 URL |
| `locationService.ts` | 用户当前位置定位 | 1. `navigator.geolocation.getCurrentPosition`<br>2. `get.geojs.io/v1/ip/geo.json`<br>3. `ipwho.is/` | GPS 3.5s 超时自动降级为双源 IP 地理定位 |

---

## 五、核心地理算法与工具（`src/utils/`）

### 1. `src/utils/geo.ts`

- **TopoJSON 解析**：通过 `topojson-client` 的 `feature()` 与 `merge()` 解析 `us-atlas/states-10m.json` 与 `world-atlas/countries-50m.json`，生成州界、国界及大洲轮廓 GeoJSON。
- **大圆距离（`getDistanceKm`）**：基于 Haversine 公式（地球半径 `R = 6371 km`）计算两点球面距离。
- **球面多边形面积（`getPolygonAreaKm2`）**：用于测面积模式下计算任意多边形区域的实际地理面积（`km²`）。
- **空间检索**：`getNearbyEntities`（默认半径 `55km`、最多返回 6 个）与 `getSharedVenueEntities`（同场馆实体聚合）。
- **动态几何生成**：`createArcGeoJSON`（航线/对阵大圆弧线）、`getDayNightTerminatorGeoJSON`（按当前时间太阳直射点计算全球晨昏线阴影多边形）、`getGeoReferenceLinesGeoJSON`（赤道、南北回归线、南北极圈）。

### 2. `src/utils/timezone.ts`

- 维护美国各州代码（`STATE_TIMEZONE_MAP`）与国际国家/城市代码（`COUNTRY_OR_CITY_TZ`）到 IANA 时区及中文标签的映射，通过共享辅助函数 `resolveTimezoneInfo` 统一解析。
- 提供 `getStateLocalTime`（格式化当地时间）、`getTimezoneOffsetMinutes`（计算含夏令时的 UTC 分钟偏移，无匹配时按经度估算）与 `getTimezoneDiffText`（生成两地时差描述，如 `对方快 +3h` / `无时差`）。

### 3. 全局无障碍与交互样式（`src/index.css`）

- 统一可交互元素 `cursor: pointer` 指针样式与高对比度 `:focus-visible` 键盘焦点环。
- 接入 `@media (prefers-reduced-motion: reduce)`，在系统开启减弱动态效果时自动禁用脉冲与过渡动画。

---

## 六、项目工程规范与工作区技能（`.agents/`）

- **项目规则（`.agents/rules/`）**：
  - `code-quality-and-comments.md`：组件拆分粒度、禁止大段内联 IIFE、数据驱动去重、单一数据源与持久化、异步竞态清理及 JSDoc / Why 注释规范。
  - `world-explorer-standards.md`：技术栈与构建验证要求、MapLibre 图层幂等重建、双网络模式容错、深浅主题适配及浮层/快捷键安全规范。
- **工作区技能（`.agents/skills/`）**：
  - `ui-ux-pro-max`：离线 UI/UX 设计系统、配色、排版、无障碍与前端栈审查技能。

---

## 七、Electron 桌面端与构建配置

### 1. Electron 主进程（`electron/main.cjs`）

- **窗口参数**：初始尺寸 `1440 x 900`，最小尺寸 `960 x 640`，标题 `'全球全景探索地图 · World Explorer'`。
- **安全隔离**：`contextIsolation: true`，`nodeIntegration: false`。
- **权限放行**：监听 `session.defaultSession.setPermissionRequestHandler`，仅放行 `geolocation` 权限以支持本地定位。
- **外链处理**：通过 `win.webContents.setWindowOpenHandler` 拦截所有 `http://` / `https://` 外链，调用 `shell.openExternal(url)` 在系统默认浏览器中打开并拒绝在 Electron 内新建窗口。
- **页面加载**：开发态读取环境变量 `VITE_DEV_SERVER_URL`，生产态加载 `path.join(__dirname, '../dist/index.html')`。

### 2. Vite 构建配置（`vite.config.ts`）

- **`base: './'`**：确保打包后的 `dist/index.html` 使用相对路径引用资源，兼容 Electron `loadFile`。
- **`manualChunks` 分包策略**：
  - `maplibre-gl` → `maplibre`
  - `us-atlas` / `world-atlas` / `topojson-client` → `geo`
  - `react` / `react-dom` → `react`

---

## 八、Windows 本地重建与打包步骤

### 1. 环境准备

安装 Node.js（推荐 v20 LTS 或 v22 LTS，自带 npm）。

### 2. 初始化与依赖安装

```bash
mkdir world-explorer
cd world-explorer
npm init -y

# 安装运行时依赖
npm install react@^19.1.0 react-dom@^19.1.0 maplibre-gl@^5.5.0 lucide-react@^0.511.0 topojson-client@^3.1.0 us-atlas@^3.0.1 world-atlas@^2.0.2

# 安装开发与打包依赖
npm install -D vite@^6.3.5 @vitejs/plugin-react@^4.4.1 tailwindcss@^4.1.7 @tailwindcss/vite@^4.1.7 typescript@^5.8.3 @types/react@^19.1.2 @types/react-dom@^19.1.2 @types/topojson-client@^3.1.5 electron@^35.0.0 electron-builder@^26.0.12
```

### 3. `package.json` 关键配置

```json
{
  "name": "world-explorer",
  "private": true,
  "version": "1.0.0",
  "main": "electron/main.cjs",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "electron:dev": "electron .",
    "electron:build:win": "npm run build && electron-builder --win --x64"
  },
  "build": {
    "appId": "com.worldmap.explorer",
    "productName": "World Explorer",
    "directories": { "output": "release" },
    "files": ["dist/**/*", "electron/**/*"],
    "win": { "target": ["nsis", "portable"] }
  }
}
```

### 4. 开发与打包命令

- **本地 Web 开发调试**：`npm run dev`
- **本地 Electron 桌面调试**：`npm run electron:dev`
- **TypeScript 校验与前端构建**：`npm run build`（若 PowerShell 执行策略受限，可直调 `node node_modules\typescript\bin\tsc -p tsconfig.app.json --noEmit` 与 `node node_modules\vite\bin\vite.js build`）
- **打包 Windows 桌面安装包（输出至 `release/`）**：`npm run electron:build:win`
