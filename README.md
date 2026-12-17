# 中不正协 · CAAR

中不正协的解谜赛事与会员网站。首页提供队史、可搜索的赛事记录、队友介绍、常见问题和入会问卷。点开最新战报可以直达对应记录。访客可以阅读协会新闻，成员登录后可以登记参赛意向、查看完赛名单、投稿和联系管理员。

前端使用 React 18、React Router 和 Vite。首页的魔方由 Three.js 按需绘制，支持拖动、方向键、暂停和重置视角，离开可视区后停止绘制。开启减少动态效果时默认暂停，没有 WebGL 2 时显示静态图。Cloudflare Worker 同时提供静态页面和 `/api/` 接口，业务数据存入 D1，会话和新闻封面分别存入两个 KV 命名空间。

## 本地运行

准备 Node.js 和 npm。项目声明的最低版本为 Node.js 22.5，建议使用已验证的 Node.js 24。Wrangler 随开发依赖安装。

在仓库根目录执行以下命令。第三行仅在**首次创建空的本地数据库**时执行。

```sh
npm ci
npm run build
npx wrangler d1 execute caar-db --local --file=./schema.sql
npx wrangler dev --local --ip 127.0.0.1 --port 8793
```

打开 [本地首页](http://127.0.0.1:8793/)，从导航进入新闻页。新库没有预置账号和文章，新闻列表为空属于正常情况。未登录时访问[成员区](http://127.0.0.1:8793/#/member)应跳转到登录页。

Wrangler 从 `dist/` 提供前端资源。修改 JSX、样式或文案后，重新执行 `npm run build` 并刷新页面。本地数据默认保存在 `.wrangler/`，再次启动时可直接执行最后一条命令。

| 任务 | 命令 | 说明 |
| --- | --- | --- |
| 调整前端版面 | `npm run dev` | Vite 默认监听 127.0.0.1:5173，支持热更新 |
| 检查构建产物 | `npm run preview` | 先构建，再预览静态文件 |
| 运行自动化测试 | `npm test` | 使用 Node.js 测试运行器执行 `test/` 和 `tests/` |

Vite 的两个预览命令都不会启动 Worker。验证登录、投稿、赛事和后台操作时，请使用上面的 Wrangler 地址。

## 邀请注册

已有数据库在上线前先备份并执行迁移 `0016_registration_invites.sql`。管理员和超级管理员在「管理后台 → 邀请码」生成或删除未使用的码。完整码只在生成时显示，请及时复制。一个码限成功注册一次，未使用前有效，可手动删除。新用户使用邀请码申请邮箱验证码并注册。也可以在注册页先填邀请码，再授权 PuzzleCat 注册。已有账号直接登录，无需邀请码。

## 页面与权限

站点使用 HashRouter，地址中的 `#` 需要保留。

| 入口 | 可访问者 | 主要功能 |
| --- | --- | --- |
| `/#/`、`/#/news` | 访客 | 浏览首页、入会问卷、新闻列表与正文 |
| `/#/login`、`/#/register` | 访客 | 登录、注册 |
| `/#/hunts` | 成员 | 搜索赛事、标记参与意向、查看完赛名单与通知 |
| `/#/member`、`/#/member/news` | 成员 | 阅读公告、给管理员写信、投稿和修订稿件 |
| `/#/account` | 成员 | 管理个人资料和密码 |
| `/#/admin` | 管理员 | 管理公告、处理来信、审核稿件和管理成员 |

## 服务配置

资源绑定和定时任务在 [wrangler.jsonc](wrangler.jsonc) 中定义。

| 绑定 | 用途 |
| --- | --- |
| `ASSETS` | 前端构建目录 `dist/` |
| `DB` | D1 数据库 `caar-db`，保存会员、消息、稿件、赛事快照和审计记录 |
| `SESSIONS` | 会话 KV |
| `MEDIA` | 新闻封面 KV，支持 PNG、JPEG、WebP，每张最多 2 MiB |

本地服务变量放在根目录的 `.dev.vars` 中。不要提交密钥、数据库导出或个人数据。

- **邮件验证**需要 `RESEND_API_KEY`。用 `MAIL_FROM` 指定已验证的发件地址。浏览公开页面无需配置邮件。
- **PuzzleCat 登录**需要 `PUZZLECAT_CLIENT_ID` 和 `PUZZLECAT_CLIENT_SECRET`。缺少任一项时，登录页隐藏该入口。仓库配置指向线上回调，本地联调时需覆盖 `PUZZLECAT_REDIRECT_URI` 并与应用登记地址保持一致。详见 [OAuth 接入说明](docs/puzzlecat-oauth.md)。
- **赛事同步**由线上定时任务每 10 分钟更新一次。赛事页读取 D1 快照，刷新页面不会触发同步。新建本地库可能没有赛事数据。
- **日志**通过 `LOG_LEVEL` 控制输出级别，`AUDIT_KEEP_DAYS` 控制审计记录保留天数。

## 部署与数据库升级

1. 核对 Cloudflare 账号、Worker 名称、D1 与两个 KV 绑定。独立部署时替换仓库中的资源 ID、OAuth 应用配置和回调域名。线上密钥通过 Wrangler 的 `secret put` 或 Cloudflare 控制台设置。
2. **已有生产库禁止执行根目录的 [schema.sql](schema.sql)。** 先导出备份，核对实际表结构和已执行版本，再按[迁移说明](migrations/README.md)依次应用缺失的迁移。不要重复执行已应用的 SQL。
3. 运行 `npm test`、`npm run build`，在本地检查首页、登录和本次修改涉及的页面。
4. 确认发布目标后执行 `npx wrangler deploy`。发布后检查公开新闻、会员登录和赛事数据更新情况。

## 维护入口

| 修改内容 | 文件 |
| --- | --- |
| 路由、登录状态和页面权限 | [src/App.jsx](src/App.jsx) |
| 站点导航与首页 | [src/club/Club.jsx](src/club/Club.jsx)、[src/club/styles.css](src/club/styles.css) |
| 魔方和视觉素材 | [src/club/cube/](src/club/cube/)、[src/club/Marks.jsx](src/club/Marks.jsx)、[src/club/Prints.jsx](src/club/Prints.jsx) |
| 内页和表单 | [src/views/](src/views/)、[src/club/inside.css](src/club/inside.css) 及同目录的 access、news、hunts、desks 样式 |
| 中文文案与站点资料 | [src/locales/zh-CN.js](src/locales/zh-CN.js)、[src/locales/club.js](src/locales/club.js) |
| API 与定时任务 | [src/worker.js](src/worker.js)、[src/huntsCache.js](src/huntsCache.js)、[src/huntCompletions.js](src/huntCompletions.js) |

历史报刊版的调整记录见 [UI 迭代日志](docs/ui-iteration-log.md) 和 [新旧文案对照表](docs/ui-copy-comparison.md)。
