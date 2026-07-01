# 大狗音频互动网页设计规格

## 目标

第一版实现一个可部署到 Cloudflare Pages 的纯前端互动网页。页面打开后显示居中的 `大狗.jpg`，用户按住主画面时循环播放并逐步升高 `大狗.m4a`，松手后播放匹配音高的 `叫.m4a`，最后播放原始音高的 `狗叫.m4a` 并按三次犬吠时间切换图片。

项目写入 `D:\大狗叫\dagou` Git 仓库目录。Git 提交由用户手动完成。

## 技术选择

使用 Vite + TypeScript + 原生 DOM。

理由：

- 需求核心是屏幕按住、音频调度、状态机和视觉效果，不需要 React 的组件状态层。
- TypeScript 适合约束 `GameState`、音频状态和清理句柄。
- Vite 输出静态 `dist`，适合 Cloudflare Pages。

Cloudflare Pages 配置：

```text
Build command: npm run build
Build output directory: dist
```

## 资源

静态资源放入 `public/assets/`：

```text
public/assets/大狗.jpg
public/assets/叫.jpg
public/assets/大狗.m4a
public/assets/叫.m4a
public/assets/狗叫.m4a
```

页面通过相对静态路径加载资源，例如 `/assets/大狗.jpg`。第一版不依赖数据库、后端 API、Cloudflare Worker 或服务器端音频处理。

## 页面布局

视觉方向采用极简调试版：

- 背景保持白色或浅色。
- 页面顶部或角落显示 `大狗值：0%` 以及必要状态信息。
- 主画面显示 `大狗.jpg`，水平和垂直居中。
- 底部放置调试输入框：
  - `Initial interval ms`，默认 `500`
  - `Initial shake amplitude px`，默认 `2`

第一版按住判定规则：

- 主画面区域可以按住触发互动。
- 调试输入框区域不触发按住逻辑，避免点击输入框时播放音频。
- 使用 `pointerdown` / `pointerup` / `pointercancel` 作为主输入事件。

后续删除调试输入框后的布局规则：

- 原调试输入框区域并入按住判定区。
- 删除后狗图相对整屏中心明显上移一小段，避免视觉重心偏低。
- 删除输入框不改变核心状态机和音频流程。

## 状态机

使用以下状态：

```ts
type GameState =
  | "idle"
  | "holding"
  | "released"
  | "waitingDogBark"
  | "dogBarking";
```

状态含义：

- `idle`：显示 `大狗.jpg`，大狗值为 `0%`，不播放音频，允许开始。
- `holding`：用户按住主画面，循环播放 `大狗.m4a`，每两次为一组，每组后升高音高。
- `released`：用户松手，停止大狗循环，播放 `叫.m4a`，图片切换为 `叫.jpg` 并同步放大。
- `waitingDogBark`：`叫.m4a` 播放结束，图片切回 `大狗.jpg`，清理视觉效果，等待 `1000ms`。
- `dogBarking`：播放 `狗叫.m4a`，按三次犬吠时间切换 `叫.jpg` / `大狗.jpg`，播放结束后重置并回到 `idle`。

除 `idle` 外，用户输入不应重新开始流程。

## 音高与大狗值

参考 `dagou_pitch_summary.md`：

- 已分析主音频总提高约 `12.17` 个半音。
- 平均每次提高约 `0.869` 个半音。
- 第一版使用 `HTMLAudioElement.playbackRate` 控制 pitch ratio。

实现规则：

- 初始 pitch 从低音开始。
- 每组播放两次 `大狗.m4a`。
- 每组结束后，`currentStep` 增加一次。
- `maxStep = 30`。
- `dogValue = currentStep / maxStep * 200`，范围限制在 `0` 到 `200`。
- 到达 `200%` 后，音高和大狗值停止继续增加，但继续保持最高 pitch 播放，直到用户松手。
- 松手时记录 `releasePitchRatio`，`叫.m4a` 使用相同 pitch ratio。
- `狗叫.m4a` 始终使用原始音高和原始速度。

每组间隔：

```ts
const progress = dogValue / 200;
const intervalMs = lerp(initialIntervalMs, 20, progress);
```

间隔随大狗值增加平滑缩短。

## 视觉效果

按住阶段：

- `大狗.jpg` 随大狗值逐渐变红。
- 接近正常音高前 40% 开始震动。
- 震动幅度随大狗值增加而变大，初始幅度来自 `Initial shake amplitude px`。
- 超过正常音高后，在图片上方显示简化烟雾效果。

松手阶段：

- 切换为 `叫.jpg`。
- 移除变红、震动、烟雾。
- `叫.jpg` 根据 `叫.m4a` 的 `currentTime / duration` 同步放大。
- `叫.m4a` 播放结束后清除放大效果。

狗叫阶段：

- 开始时显示 `大狗.jpg`。
- 根据写死的三段犬吠时间切换为 `叫.jpg`，每段结束后切回 `大狗.jpg`。
- `狗叫.m4a` 播放结束后保持 `大狗.jpg`。

## 狗叫时间分析

已使用项目内 `imageio_ffmpeg` 将 `狗叫.m4a` 解码为 44100Hz mono PCM，并按 10ms RMS 能量窗口分析三次犬吠。音频总时长约 `1408ms`，三次主要犬吠时间写死为常量，运行时不做动态识别：

```ts
export const DOG_BARK_IMAGE_TIMINGS = [
  { startMs: 260, endMs: 510 },
  { startMs: 550, endMs: 780 },
  { startMs: 840, endMs: 1030 },
];
```

## 模块边界

建议文件结构：

```text
src/state.ts
src/audio.ts
src/visual.ts
src/main.ts
src/styles.css
```

职责：

- `state.ts`：定义状态、初始值、pitch 计算、大狗值计算和状态重置。
- `audio.ts`：创建和控制音频实例，播放大狗、叫、狗叫，停止音频并处理 playbackRate。
- `visual.ts`：更新图片、滤镜、震动、烟雾、放大和狗叫图片切换。
- `main.ts`：读取 DOM、绑定输入事件、协调状态切换和清理逻辑。
- `styles.css`：页面布局、移动端触摸限制、调试区样式和视觉效果。

## 清理规则

每次状态切换必须清理：

- pending timeout
- interval
- animationFrame
- 正在播放或排队播放的音频实例
- 图片 transform
- 变红 filter / overlay
- 震动效果
- 烟雾效果
- `叫.jpg` 放大动画
- 狗叫图片切换 timeout

关键约束：

- 松手后不能继续排队播放新的 `大狗.m4a`。
- `released`、`waitingDogBark`、`dogBarking` 中不能重新触发。
- 只有 `dogBarking` 播放结束并重置后，才允许下一轮。

## 移动端适配

页面需要适配手机屏幕：

- `html`、`body` 全屏，禁止页面滚动和横向滚动。
- 主按住区域禁止文本选择、长按菜单和滚动干扰。
- 调试输入框区域允许正常点击、聚焦和输入。
- 音频必须由用户手势触发；第一次 `pointerdown` 时准备或恢复音频能力。

## 验证标准

完成后至少验证：

- `npm run build` 成功。
- 初始页面显示居中的 `大狗.jpg` 和 `大狗值：0%`。
- 点击调试输入框不会触发音频播放。
- 按住主画面会进入 `holding` 并播放 `大狗.m4a`。
- 每组两次 `大狗.m4a` 后才提升 pitch。
- 大狗值从 `0%` 增加到 `200%`，到顶后不继续增加。
- 松手后立即停止大狗循环并播放 `叫.m4a`。
- `叫.m4a` 使用松手瞬间 pitch ratio。
- `叫.jpg` 随 `叫.m4a` 同步放大。
- `叫.m4a` 结束后等待 `1000ms`，再播放 `狗叫.m4a`。
- 狗叫阶段按写死时间切换 `叫.jpg` / `大狗.jpg`。
- `狗叫.m4a` 结束后重置并允许下一轮。
- Cloudflare Pages 可使用 `npm run build` 和 `dist` 部署。
