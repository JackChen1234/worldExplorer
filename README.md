# 全球全景探索地图 · World Explorer

基于 **React 19 + TypeScript + MapLibre GL + Electron** 构建的跨平台桌面端与 Web 端全球地理探索应用。内置 **264 个全球实体**（知名企业、顶尖高校、多联赛职业体育球队），集成实时赛程/比分/多年合同/伤病/积分榜、实时气象雷达、昼夜晨昏线、地理测量、多源逆地理编码、地图右键自定义标点与地点收藏等功能。

- **在线体验（GitHub Pages）**：https://jackchen1234.github.io/worldExplorer/
- **详细技术文档**：请参阅 [开发技术文档](./World_Explorer_开发技术文档.md)

---

## 核心功能

- **多风格底图与双网络模式**
  - 支持 `3d-city`（3D 建筑白模）、`street`（街道）、`satellite`（卫星影像）、`dark`（暗夜）4 种底图风格，所有地图文字 Sprite 与控件（归属条、比例尺、浮层面板）均自适应深浅双主题。
  - 支持 **全球原版（`global`）**（ArcGIS / Bing / OpenFreeMap）与 **国内极速（`cn`）**（高德瓦片）一键切换，切底图/切网络后业务图层自动幂等重建。
- **17 项叠加图层、美国州界高亮与原生点聚合**
  - **地理与环境层（7 项）**：州/国家边界（`us-atlas` / `world-atlas` TopoJSON，支持美国州界点击选中与高亮填充）、旗帜与首都/城市/港口标签、经纬参考线（赤道/回归线/极圈）、实时昼夜晨昏线、分布热力图、RainViewer 实时降水雷达、全球城市天气。
  - **企业、高校与体育地标（10 项，共 264 个实体）**：覆盖 68 家全球知名企业（`company`）、44 所顶尖高校（`university`），以及 NBA（30 支）、NFL（32 支）、CBA（21 支）、WNBA、MLB、NHL、国际足球（`football`）与中超（`csl`）球队主场，支持 MapLibre 原生聚合缩放展开。
- **体育赛事中心与主客场航线对比**
  - 接入 ESPN 公开接口（Electron 桌面端自动清洗请求头防 CDN 拦截），提供实时/近期比分看板（休赛日自动回退至近 7 天窗口）与按分区/赛区分组的积分榜（含季后赛种子排位）。
  - 球队详情面板支持查看已结束/即将开赛赛程、全队公开薪资总计、球队阵容（按公开年薪降序排列，支持搜索与伤病筛选）、球员多年逐年合同明细、结构化伤病详情（部位/预计复出/中文标签）及赛季技术统计。
  - 选中对手后可在地图上绘制大圆航线弧线，并展示两地直线距离、预计飞行时长、时差对比与实时天气温差。
- **实时气象、地理测量与右键自定义标点**
  - 集成 Open-Meteo 实时天气、WMO 天气状态解析与 RainViewer 降水雷达帧。
  - 支持球面测距（`m` / `km` / `mi`）与多边形测面积（`m²` / 公顷 / `km²`），测量浮窗内支持「测距 ↔ 测面积」一键切换、撤销与清空。
  - 地图右键菜单支持添加自定义标点（名称、备注、标签、5 种主题色）、快捷发起测量、查看当地天气与逆地理地址、复制经纬度。
- **多源智能搜索、并发定位与本地持久化**
  - 本地即时检索内置地标、美国各州、全球首都/主要城市与港口；远程检索整合 ArcGIS / Photon / OSM Nominatim 及 **Wikipedia 中→英跨语言回退**；逆地理编码支持解析 OSM `extratags` 建筑元信息生成结构化兜底摘要。
  - 定位服务采用 **浏览器 GPS + IP（GeoJS / ipwho.is）并发竞速** 策略，缩短桌面端与 Web 端定位耗时。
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
| CI / CD | GitHub Actions（自动化类型检查、单元测试、构建与 GitHub Pages 发布） |

---

## 目录结构

```text
worldExplorer/
├── .github/
│   └── workflows/
│       ├── ci.yml                # 自动类型检查、单元测试与生产构建
│       └── deploy-pages.yml      # 推送至 main 后自动部署到 GitHub Pages
├── electron/
│   └── main.cjs                  # Electron 主进程（窗口安全加固、定位权限、外链拦截、ESPN 请求头清洗）
├── scripts/
│   ├── pack.sh                   # macOS / Windows 跨平台一键打包脚本
│   └── run-tests.mjs             # 自动化单元测试运行脚本
├── tests/
│   └── core.test.ts              # 地理计算、时区、体育/地理编码工具与实体库完整性测试
├── src/
│   ├── components/               # UI 组件（地图容器、图层面板、搜索栏、侧边栏子模块、赛事面板、测量 HUD 等）
│   ├── data/                     # 模块化静态数据集（企业/高校/体育联盟 5 大模块、州界、全球首都与港口等）
│   ├── hooks/                    # 自定义 Hooks（localStorage 持久化）
│   ├── map/                      # MapLibre 样式配置、弹窗构建与分域图层幂等同步
│   ├── services/                 # 外部公开 API 服务（地理编码、并发定位、ESPN 赛事、Open-Meteo/RainViewer 气象）
│   ├── types/                    # TypeScript 核心类型定义
│   ├── utils/                    # 地理计算、时区换算、HTTP 超时封装、深浅自适应动态 Sprite 生成
│   ├── App.tsx                   # 应用状态中心与主布局
│   ├── main.tsx                  # React 入口
│   └── index.css                 # 全局样式、浅/深地图控件主题与无障碍交互规范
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

### 本地开发与测试

```bash
# 启动 Web 开发服务器（Vite）
npm run dev

# 启动 Electron 桌面端调试
npm run electron:dev

# 运行自动化单元测试
npm test
```

### 类型检查与生产构建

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

### 跨平台桌面端打包（macOS / Windows）

内置 `electron-builder` 配置及 [`scripts/pack.sh`](./scripts/pack.sh) 一键打包脚本，产物输出至 `release/` 目录：

```bash
# 打包 macOS (.dmg / dir)
npm run pack:mac

# 打包 Windows x64 (.exe 安装包与便携版)
npm run pack:win
# 或
npm run pack:exe

# 同时打包 macOS 与 Windows x64（仅构建一次前端资源）
npm run pack:all
```

脚本支持附加参数：

```bash
# 打包前清理 release/ 目录
./scripts/pack.sh all --clean

# 跳过 npm run build，直接复用已有 dist/ 打包
./scripts/pack.sh mac --skip-build
```

---

## 快捷键与交互

| 快捷键 | 功能说明 |
| --- | --- |
| `Ctrl + K` / `Cmd + K` / `/` | 聚焦顶部搜索框（非输入框聚焦状态下） |
| `Escape` | 收起搜索下拉、关闭右上角面板与右键菜单、退出测量模式 |
| 地图左键点击 | 选中内置地标或美国州界（`zoom < 9`）查看详情与高亮，或对任意地点执行逆地理编码与天气查询 |
| 地图右键点击 | 打开快捷操作菜单（添加自定义标点、测距、测面积、查天气地址、复制坐标） |

---

## 外部数据源说明

应用在前端直接请求以下公开接口（内置超时控制与降级容错，无需自建后端）：

- **底图与地理编码**：ArcGIS、Bing、OpenFreeMap、高德地图（`cn` 模式）、Photon、OSM Nominatim、Wikipedia REST / Search API
- **气象与雷达**：Open-Meteo、RainViewer
- **体育赛事**：ESPN 公开体育数据接口
- **定位服务**：浏览器 Geolocation API 与 GeoJS / ipwho.is 并发竞速定位
