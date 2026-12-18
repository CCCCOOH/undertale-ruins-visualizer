# Undertale OST 005 — Ruins | Music Visualizer

> *"(The shadow of the ruins looms above, filling you with determination.)"*

一个基于 **Web Audio API** 与 **HTML5 Canvas** 构建的 **Undertale 遗迹（Ruins）主题交互式音乐可视化网页应用**。零外部运行时依赖，内置 `Undertale OST 005 - Ruins` 音频，并支持随时加载本地音频文件实时可视化。

---

## 演示截图

### 1. Determination Soul（决心之魂 · 默认模式）
像素红心随低频跳动，环绕对称径向频谱柱、实时环形波形、八角存档星环与节拍扩散波纹。

![Soul Mode](docs/screenshots/soul.png)

### 更多视觉模式

| 2. Ruins Pillars（遗迹柱廊） | 3. Save Point Starfield（存档点星海） | 4. Battle Box（经典战斗框） |
| :---: | :---: | :---: |
| ![Pillars Mode](docs/screenshots/pillars.png) | ![Starfield Mode](docs/screenshots/starfield.png) | ![Battle Box Mode](docs/screenshots/battle.png) |

---

## 核心特性

- **4 种实时可切换视觉模式**
  - `1 SOUL`：居中像素决心红心 + 对称径向频谱 + 环形示波器 + 节拍波纹。
  - `2 PILLARS`：分段遗迹石柱频谱 + 金色峰值停留条 + 镜面倒影 + 顶部旋律示波器。
  - `3 STARFIELD`：3D 透视金色存档星海 + 谐波频段光环。
  - `4 BATTLE BOX`：经典 Undertale 黑白像素战斗框 + 悬浮红心 + 音律弹幕粒子 + `FRISK LV 1 HP 20/20` 状态栏。
- **实时音频频谱分析**
  - 使用 Web Audio API `AnalyserNode` (`fftSize = 2048`) 分离低频（Bass）、中频（Mid）、高频（High）并驱动顶部实时能量表与节拍检测。
  - 预解码整首音轨生成底部可拖拽波形进度条。
- **沉浸式氛围与主题**
  - 飘落红金落叶、漂浮金色微尘、遗迹石柱背景、可开关复古 CRT 扫描线。
  - 内置 4 套 Undertale 灵感配色：**Ruins Purple** / **Golden Flowers** / **Waterfall Cyan** / **CORE Amber**。
  - 顶部 `+ AUDIO` 按钮支持导入任意本地音频（`.mp3` / `.m4a` / `.wav` / `.ogg` / `.mp4`）。

---

## 快速开始

由于浏览器安全策略限制本地 `file://` 直接加载 Web Audio 解码请求，请通过任意静态 HTTP 服务器运行：

```bash
# 克隆仓库
git clone https://github.com/CCCCOOH/undertale-ruins-visualizer.git
cd undertale-ruins-visualizer

# 使用 Python 启动本地服务
python3 -m http.server 8765
```

然后在浏览器访问：`http://localhost:8765`，点击 **ENTER THE RUINS** 即可开始播放与体验。

---

## 快捷键与操作

| 按键 / 操作 | 功能 |
| :--- | :--- |
| `Space` | 播放 / 暂停 |
| `1` `2` `3` `4` | 切换 4 种视觉模式 |
| `F` | 切换全屏 |
| 拖拽底部波形条 | 精准跳转播放进度 |
| `+ AUDIO` | 加载本地自定义音频文件 |
| `CRT: ON/OFF` | 开关复古扫描线滤镜 |

---

## 项目结构

```text
undertale-ruins-visualizer/
├── index.html               # 页面结构与 HUD 控件
├── style.css                # Undertale 像素风与 4 套主题样式
├── visualizer.js            # Web Audio 分析引擎与 4 种 Canvas 渲染模式
├── audio/
│   └── ruins.m4a            # Undertale OST 005 - Ruins 音频
├── docs/
│   └── screenshots/         # 演示截图
└── README.md
```

---

## 致谢

- 灵感与配乐源自 Toby Fox 创作的经典游戏 **UNDERTALE**（OST 005 - *Ruins*）。本项目仅用于个人学习与音乐可视化演示。
