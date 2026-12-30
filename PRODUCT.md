# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

由用户授权重写：TypeScript、React Router Framework Mode 与 Vite；构建为可由 Cloudflare 静态托管的真实 HTML。

## Users

- 主要读者是通过 `heyiweiben.com` 阅读何以为本个人文章的人。
- 作者在 `post/` 完成正文、标题、摘要和最终公开表达；明确授权发布后，Mac Hermes/观澜负责网站发布版转换、部署和线上维护。当前没有默认定时任务。

## Product Purpose

网站只承担两件事：让访问者对首页留下清晰的视觉印象，并让文章舒适、清楚地被阅读。成功意味着首页焦点明确、文章入口不重复、长文在桌面与手机上都易读。

## Positioning

它是一份围绕技术、商业与生活展开的个人独立网络刊物，不是个人履历页、项目展示页或内容门户。

## Operating Context

- `post/` 是文章母稿真源，`content/posts/` 是网站发布副本。
- Windows Codex 主要负责网站架构、视觉、前端实现、响应式适配和本地质量验收，不默认承担文章写作或发布版转换。
- Mac Hermes/观澜负责母稿整理与审稿、发布版转换、发布前检查，以及获授权后的 Git 推送、部署和线上回读；默认不生成或改写作者的公开表达。
- Windows 与 Mac 分别在 Agent 工作区、Vault 和 Syncthing 范围之外维护独立网站 clone；GitHub 远端是网站已发布代码和正式部署的历史基线。
- Syncthing 只同步母稿、项目规则和状态记录，不同步网站工作树、`.git` 或代码 patch。
- 两端开始工作前必须 fetch 并确认本机 Git 工作树和远端基线；网站代码只通过 Git 提交、分支和 GitHub 同步。

## Capabilities and Constraints

- 展示首页、文章归档、独立每日新闻栏目与按日正文、关于、轻量分类与标签索引。
- 保留现有已发布文章 URL、别名、RSS、站点地图、404、图标与分享图片。
- 所有公开页面在构建时输出真实 HTML；`draft: true` 永远不可访问。
- 未经明确授权，不发布文章、不推送 Git、不操作公众号、不创建或修改定时任务。
- 网站版可调整元数据、资源路径与格式，但不得静默改变作者观点。
- 首页文章只出现一次；分类和标签不进入主导航。

## Brand Commitments

- 名称为“何以为本”，页尾署名“何以为本 Lab”。
- 首页固定文案为“问题之下”“在技术、商业与生活之间。”
- 微信公众号名称为“何以为本Lab”。
- 用户已确认以当代山水为主题的五张参考图与拆分素材，位于 `references/locked/v1/` 与 `static/images/landscape/`。

## Evidence on Hand

- 已发布文章及其真实元数据位于 `content/posts/`，公开数量由 Markdown 的 `draft` 状态自动决定。
- 关于页真实文字位于 `content/about.md`。
- 已确认的五张页面参考图位于 `references/locked/v1/`。
- 已确认的分层山水素材位于 `static/images/landscape/`。
- 项目没有可用于宣传的客户数据、奖项、媒体背书或商业指标，未来工作不得虚构。

## Product Principles

1. 文章是主体，视觉服务阅读而不替代阅读。
2. 首页只给一次清晰的文章入口，避免门户式堆叠。
3. 母稿、网站发布版和线上状态边界清楚，可追溯、可交接。
4. 静态 HTML、稳定 URL 与无 JavaScript 可读性优先于炫技。
5. 动效有明确焦点并尊重减少动态效果的系统偏好。
6. 每日新闻让读者打开页面就能读到当天发生的事。头条标题下面直接写事实，后续每条各有一个具体标题和一段正文。原文引用随文标注，文末保留来源。选题优先 AI、独立开发、消费与创业，其他领域只收录重大变化。个人判断、行动建议和内部核验过程都不进入公开页面。

## Accessibility & Inclusion

- 键盘可操作，焦点清晰，语义结构完整。
- 正文对比度与中文行宽满足长文阅读。
- `prefers-reduced-motion` 下停用首页景深动画并使用静态山水合成图。
