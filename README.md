# 大狗音频互动网页

纯前端 Vite + TypeScript 项目，用于部署到 Cloudflare Pages。

## 本地运行

```bash
pnpm install
pnpm run dev
```

## 构建

```bash
pnpm run build
```

构建输出目录为 `dist`。

## Cloudflare Pages 部署设置

在 Cloudflare Pages 中使用以下设置：

```text
Framework preset: Vite
Build command: pnpm run build
Build output directory: dist
Deploy command: 留空
Root directory: /
```

不要在 Pages 的 Deploy command 中填写 `npx wrangler deploy`。

这个项目是静态 Pages 项目，不需要 Wrangler、Worker、后端 API 或服务器端音频处理。Cloudflare Pages 会在 `pnpm run build` 成功后自动部署 `dist` 目录。

如果 Deploy command 填了 `npx wrangler deploy`，Cloudflare 会尝试把项目当成 Worker 部署，并可能出现以下错误：

```text
The `assets` property in your configuration is missing the required `directory` property.
```

遇到这个错误时，清空 Cloudflare Pages 项目设置里的 Deploy command，然后重新部署。

## Cloudflare Workers 部署设置

如果你使用的是 Cloudflare 的 `Create a Worker` 页面，而不是 Pages 页面，则使用：

```text
Build command: pnpm run build
Deploy command: npx wrangler deploy
Path: /
```

仓库根目录已经包含 `wrangler.jsonc`，其中 `assets.directory` 指向 `./dist/`。Wrangler 会把 Vite 构建后的 `dist` 目录作为静态资源上传。
