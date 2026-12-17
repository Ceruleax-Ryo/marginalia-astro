# Marginalia · 旁注

一份用 Astro 6 制作的双语个人期刊模板。首页用动态线稿做插图，文章按篇编号，阅读页支持章节导航、脚注、收藏和打印。全文搜索在浏览器中完成，部署只需要静态文件。

A static journal for writing in Chinese and English. It includes six animated cover illustrations, Markdown and MDX posts, in-browser search, bookmarks, print styles and a reading mode. No database or external font service is required.

## 开始使用 · Quick start

推荐使用 Node.js 24（24.16.0 或更高的 24.x）和 npm，完整版本范围见 `package.json` 的 `engines`。下载源码并解压，或从 GitHub 模板创建自己的仓库后克隆到本地，在包含 `package.json` 的目录运行以下命令。

```sh
npm ci
npm run dev
```

Open the local URL printed by Astro. Edit [src/site.ts](src/site.ts) to change the journal name, author and profile. Replace the four samples in [src/content/posts](src/content/posts) with your own writing. Run `npm run build` and serve the contents of `dist/` from a static host.

## 站点配置 · Configuration

直接修改 [src/site.ts](src/site.ts) 中的默认值，或复制 [.env.example](.env.example) 为 `.env.local` 做本地覆盖。修改环境变量后重启开发服务。部署时可在构建环境中设置同名变量。

| 变量 | 默认值 | 用途 |
| --- | --- | --- |
| `SITE_NAME` | Marginalia | 页眉、浏览器标题和页脚的短站名 |
| `SITE_OWNER` | Alex Chen | 目录与关于页的大标题、文章署名和引用 |
| `SITE_SUBTITLE` / `SITE_SUBTITLE_EN` | 见站点配置 | 中英文简介 |
| `SITE_ABOUT` / `SITE_ABOUT_EN` | 见站点配置 | 中英文关于页正文 |
| `SITE_URL` | 留空 | 站点的协议与域名，填写后生成 canonical 链接 |
| `BASE_PATH` | `/` | 站点挂载路径，子目录示例为 `/journal/` |
| `LOCAL_POSTS` | `false` | 设为 `true` 时仅从 `src/content/local/` 读取文章 |

`.env.local` 和 `src/content/local/` 默认由 Git 忽略。想在维护模板的同时写自己的文章，可在该目录下创建 `zh/` 和 `en/`，并开启 `LOCAL_POSTS`。这类文章需要自行备份。**构建产物仍会包含选中目录的已发布文章和全文索引**。在其他机器上构建时，需同时提供相应的文章与环境变量。

## 写作 · Writing

在 `src/content/posts/zh/` 或 `src/content/posts/en/` 下新建一个文件，例如 `first-note.md`。文件名使用小写英文字母、数字和连字符。路径决定文章语言、永久链接和本机收藏记录。中英文文章独立发布，共用一套正整数篇号，按日期倒序排列。

```md
---
number: 5
date: 2025-11-12
title: "纸的厚度"
category: 随笔
abstract: "折起一角，纸的厚度就变得清楚了。"
---

## 第一折

我在纸角做了一个记号。[^paper]

[^paper]: 这张纸来自一本旧笔记本。
```

- 必填字段为 `number`、`date` 和 `title`。另可设置 `category`、`abstract`、`keywords` 和 `draft`。详见 [内容模型](src/content.config.ts)。
- 二级标题自动生成章节目录。参看 [中文脚注](src/content/posts/zh/train-ticket.md)、[英文译文](src/content/posts/en/ticket.md)、[英文短文](src/content/posts/en/last-line.md) 和 [MDX 交互图](src/content/posts/zh/spacing.mdx)。删除这四篇即可清空示例。
- `draft: true` 会从生成的文章页、列表与搜索索引中排除文章。提交到公开仓库的草稿源码仍然可见。
- 搜索快捷键为 `/`。切换界面语言会保留正文原文。分类名在 [站点配置](src/site.ts) 中映射，默认支持 Design、Technology 和 Essay。

For English posts use `en/my-essay.md` and a unique positive integer for `number`. Second-level headings create the table of contents. Use `draft: true` to exclude a post from the generated site. Draft source files remain visible in a public repository.

## 界面语言与译文 · Languages

页眉和阅读侧栏的地球图标用于选择界面语言。默认跟随浏览器首选语言，`zh` 及其地区变体使用中文，其余使用英文。手动选择保存在本机，可随时改回自动。切换界面不改变正文、筛选条件或收藏。

正文语言由文章目录 `zh/` 或 `en/` 决定。独立文章无需语言字段。发布译文时，在译文的 frontmatter 中加一行，指向原文的内容 ID，省略扩展名。

```yaml
translationOf: zh/train-ticket
```

每个版本都有独立篇号、网址和收藏记录。原文和译文都已发布时，系统生成双向链接和 `hreflang`，两篇都标为 `ZH & EN`。单语文章标为 `ZH` 或 `EN`。目录的中文与 English 筛选按当前正文语言列出，双语筛选列出已配对的两个版本。切换语言时保留仍有结果的分类。

The interface follows the browser’s primary language by default. Use the globe to override it. To pair two published articles, add `translationOf: zh/train-ticket` to the translation only. Give each edition a unique number. Each version links back to the other, and the language filter selects the language of the text.

## 视觉与交互 · Design

- [首页图版](src/components/Plates.astro) 支持切换、暂停和系统减少动态效果偏好。首页地址加上 `?fig=3` 可查看梯度下降，加上 `?fig=5` 可查看旋转位置编码。图形计算与时钟分别位于 [geometry.ts](src/scripts/geometry.ts) 和 [animate.ts](src/scripts/animate.ts)。
- [公共布局](src/layouts/Site.astro) 管理导航、搜索和页脚。[文章布局](src/layouts/Article.astro) 管理阅读侧栏、字号、引用和打印。正文与章节链接在禁用脚本时仍可阅读。
- [配色](src/styles/theme.css)、[基础排版](src/styles/base.css)、[正文](src/styles/editorial.css) 和 [动效](src/styles/interactions.css) 可单独调整。收藏、主题和阅读偏好保存在浏览器内。

## 检查与部署 · Deployment

`npm run format` 使用 Prettier 整理代码，跳过文章和本地配置。界面控件使用 `ui` 加大写字母开头的 ID，例如 `uiFind`，避免占用 Markdown 自动生成的章节锚点。

```sh
npm run format:check
npm run lint
npm run check
npm test
npm run build
npm run verify
npm run preview
```

`verify` 检查已生成的 `dist/` 中的导航、搜索路径、文章语言和 canonical 地址。[GitHub Actions](.github/workflows/ci.yml) 分别检查根路径和子目录构建，不会自动部署。

浏览器回归测试在临时目录中构建独立样例，覆盖搜索、收藏、脚注、多实例 MDX 和无脚本窄屏目录。首次运行前用 `npx playwright install chromium` 安装测试浏览器，然后执行 `npm run test:browser`。已安装 Chrome 的用户也可以设置环境变量 `PLAYWRIGHT_CHANNEL=chrome` 后直接运行测试。测试不使用个人文章或已有的 `dist/`。

- **1Panel / 静态托管**　设置 `SITE_URL=https://example.com`，替换为自己的域名。构建后上传 `dist/` 里面的文件到静态网站根目录，保留目录结构。
- **GitHub Pages 项目站点**　构建时使用 `SITE_URL=https://your-name.github.io` 和 `BASE_PATH=/your-repository/`。正文里手写的绝对路径也应包含对应前缀。

For a subdirectory deployment, set `SITE_URL` to the origin and `BASE_PATH` to the path with leading and trailing slashes. Publish only the generated files in `dist/`.

## 许可 · License

Copyright © 2026 Ceruleax Ryo. The template code, documentation and four sample posts in `src/content/posts/` are released under the [MIT License](LICENSE).

模板代码、文档与四篇示例文章采用 MIT 许可。随附字体各自遵循 SIL Open Font License，许可文本见 [Newsreader](public/fonts/Newsreader-OFL.txt) 与 [Departure Mono](public/fonts/DepartureMono-OFL.txt)。
