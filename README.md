# 全球全景探索地图 · World Explorer

基于 **React 19 + TypeScript + MapLibre GL + Electron** 构建的跨平台桌面端与 Web 端全球地理探索应用。集成了全球知名企业、顶尖高校、职业体育联赛（赛程 / 比分 / 阵容 / 积分榜 / 主客场航线对比）、实时气象雷达、昼夜晨昏线、地理测量、逆地理编码、地图右键自定义标点与地点收藏等功能。

> 更多架构细节、数据模型与算法说明请参阅 [开发技术文档](./World_Explorer_开发技术文档.md)。

---

## 核心功能

- **多风格底图与双网络模式**
  - 支持 `3d-city`（3D 建筑白模）、`street`（街道）、`satellite`（卫星影像）、`dark`（暗夜）4 种底图风格。
  - 支持 **全球原版（`global`）**（ArcGIS / Bing / OpenFreeMap）与 **国内极速（`cn`）**（高德瓦片）一键切换，并支持切底图/切网络后业务图层幂等重建。
- **17 项叠加图层与原生点聚合**
  - **地理与环境层（7 项）**：州/国家边界（`us-atlas` / `world-atlas` TopoJSON）、旗帜与首都/城市/港口标签、经纬参考线（赤道/回归线/极圈）、实时昼夜晨昏线、分布热力图、RainViewer 实时降水雷达、全球城市天气。
  - **企业、高校与体育地标（10 项）**：覆盖全球科技与知名企业（`company`）、顶尖高校（`university`）以及 NBA、WNBA、NFL、NHL、MLB、国际足球（`football`）、CBA、CSL 等职业体育联赛主场，支持 MapLibre 原生聚合缩放展开。
- **体育赛事中心与主客场航线对比**
  - 实时/近期比分看板与分区积分榜，点击球队直接定位至对应主场地图实体。
  - 球队详情面板支持查看已结束/即将开赛赛程、球队阵容（支持关键词与伤病筛选）、球员详情与赛季数据。
  - 选中对手后可在地图上绘制大圆航线弧线，并展示两地直线距离、预计飞行时长、时差对比与实时天气温差。
- **实时气象、地理测量与右键自定义标点**
  - 集成 Open-Meteo 实时天气、WMO 天气状态解析与 RainViewer 降水雷达帧。
  - 支持球面测距（`m` / `km` / `mi`）与多边形测面积（`m²` / 公顷 / `km²`），支持撤销与清空。
  - 地图右键菜单支持添加自定义标点（名称、备注、标签、5 种主题色）、快捷发起测量、查看当地天气与逆地理地址、复制经纬度。
- **智能搜索与本地持久化**
  - 本地即时检索内置地标、美国各州、全球首都/主要城市与港口，并结合 ArcGIS / Photon / OSM Nominatim / 中文维基百科进行远程地名检索。
  - 底图偏好、图层开关、网络模式、收藏夹、自定义标点及搜索历史均自动持久化至 `localStorage`，支持收藏数据 JSON 导入/导出与串联路线。

---

## 技术栈

| 类别 | 技术选型 |
| --- | --- |
| 前端框架 | React 19 (`^19.1.0`) + TypeScript (`^5.8.3`) + Vite (`^6.3.5`) |
| 样式与图标 | Tailwind CSS v4 (`^4.1.7`, `@tailwindcss/vite`) + `lucide-react` |
| 地图引擎 | `maplibre-gl` (`^5.5.0`) |
| 地理数据 | `topojson-client`、`us-atlas`、`world-atlas` |
| 桌面端封装 | Electron (`^35.0.0`) + `electron-builder` (`^26.0.12`) |

---

## 目录结构

```text
worldExplorer/
├── electron/
│   └── main.cjs                  # Electron 主进程（窗口配置、定位权限、外链拦截）
├── src/
│   ├── components/               # UI 组件（地图容器、图层面板、搜索栏、侧边栏、赛事面板、测量 HUD 等）
│   ├── data/                     # 内置地理与实体数据集（企业、高校、体育联盟、州界、首都等）
│   ├── hooks/                    # 自定义 Hooks（如 localStorage 持久化）
│   ├── map/                      # MapLibre 样式配置、弹窗构建与图层幂等同步
│   ├── services/                 # 外部公开 API 服务（地理编码、定位、ESPN 赛事、Open-Meteo/RainViewer 气象）
│   ├── types/                    # TypeScript 核心类型定义
│   ├── utils/                    # 地理计算、时区换算、HTTP 超时封装、动态 Sprite 生成
│   ├── App.tsx                   # 应用状态中心与主布局
│   ├── main.tsx                  # React 入口
│   └── index.css                 # 全局样式与无障碍交互规范
├── index.html
├── package.json
├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
├── vite.config.ts
└── World_Explorer_开发技术文档.md
```

---

## 快速开始

### 环境要求

- **Node.js**：推荐 v20 LTS 或 v22 LTS（附带 npm）

### 安装依赖

```bash
npm install
```

### 本地开发

```bash
# 启动 Web 开发服务器（Vite）
npm run dev

# 启动 Electron 桌面端调试
npm run electron:dev
```

### 类型检查与构建

```bash
# TypeScript 类型检查 + Vite 生产构建
npm run build

# 预览生产构建产物
npm run preview
```

> **Windows PowerShell 提示**：若因系统执行策略限制无法直接运行 `npm`，可直接调用本地二进制：
> ```powershell
> node node_modules\typescript\bin\tsc -p tsconfig.app.json --noEmit
> node node_modules\vite\bin\vite.js build
> ```

### 打包 Windows 桌面安装包

```bash
# 构建前端并生成 NSIS 安装包与 Portable 便携版（输出至 release/）
npm run electron:build:win
```

---

## 快捷键与交互

| 快捷键 | 功能说明 |
| --- | --- |
| `Ctrl + K` / `Cmd + K` / `/` | 聚焦顶部搜索框（非输入框聚焦状态下） |
| `Escape` | 收起搜索下拉、关闭右上角面板与右键菜单、退出测量模式 |
| 地图左键点击 | 选中内置地标查看详情，或对任意地点执行逆地理编码与天气查询 |
| 地图右键点击 | 打开快捷操作菜单（添加自定义标点、测距、测面积、查天气地址、复制坐标） |

---

## 外部数据源说明

应用在前端直接请求以下公开接口（内置超时控制与降级容错，无需自建后端）：

- **底图与地理编码**：ArcGIS、Bing、OpenFreeMap、高德地图（`cn` 模式）、Photon、OSM Nominatim、Wikipedia REST API
- **气象与雷达**：Open-Meteo、RainViewer
- **体育赛事**：ESPN 公开体育数据接口
- **IP 定位降级**：浏览器 Geolocation API（失败或超时后自动降级至 GeoJS / ipwho.is）
