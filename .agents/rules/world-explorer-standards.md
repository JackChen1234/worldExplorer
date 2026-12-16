---
trigger: always_on
description: World Explorer 技术栈、地图图层、主题适配与构建验证规范
---

# World Explorer 项目开发规则

## 一、技术栈与构建验证

1. **核心技术栈**
   - React 19 + TypeScript 5.8 + Tailwind CSS v4 + MapLibre GL 5.5 + Vite 6 + Electron 35。
   - 图标统一使用 `lucide-react`，避免混入其他图标库。
2. **改动后必须验证**
   - 每次修改代码后，必须运行 TypeScript 类型检查与生产构建，确认退出码为 `0` 且无新增类型错误。
   - 在 Windows PowerShell 若因执行策略无法直接调用 `npm` / `npx`，可直接执行：
     - 类型检查：`node node_modules\typescript\bin\tsc -p tsconfig.app.json --noEmit`
     - 生产构建：`node node_modules\vite\bin\vite.js build`

## 二、地图与地理数据规范

1. **底图切换幂等性**
   - MapLibre 调用 `map.setStyle(...)` 切换底图会清空所有自定义 Source 与 Layer；所有业务图层（国旗、经纬线、晨昏线、热力图、实体聚合、自定义标点、测量线面）必须统一在 `syncAllMapLayers` 中幂等重建，确保切底图或切网络模式后自动恢复。
2. **网络模式与容错**
   - 严格兼容 `global`（全球原版）与 `cn`（国内高德极速）两种网络模式。
   - 所有外部 HTTP 请求（气象、体育赛程、地理编码）必须设置合理超时与异常兜底，返回 `null` 或空列表，不得阻塞地图核心交互。
3. **分类扩展一致性**
   - 新增或修改 `LayerCategory` 时，必须同步检查并更新 `src/types/map.ts`、`src/data/categories.ts`、`src/App.tsx`（`INITIAL_OVERLAYS` 与 `countsByCategory`）。

## 三、UI / UX 与交互规范

1. **深浅主题双模式适配**
   - 所有浮层卡片、弹窗、右键菜单、按钮均需同时适配深色（`isDark === true`）与浅色（`isDark === false`）底图，禁止在浅色模式下写死仅适合深色背景的文字或边框颜色。
2. **浮层边界与互斥管理**
   - 右键菜单、气泡等基于鼠标坐标定位的浮层必须做视口边界夹紧（clamp），防止贴近屏幕边缘时被裁切。
   - 右上角下拉面板之间保持互斥展开，点击外部或按 `Escape` 时应统一收起浮层并退出测量模式。
3. **快捷键安全**
   - 注册全局快捷键（如 `Ctrl+K`、`/`、`Escape`）时，需先检测当前焦点是否位于 `INPUT` / `TEXTAREA` / `SELECT` / `contentEditable`，避免干扰正常输入。
