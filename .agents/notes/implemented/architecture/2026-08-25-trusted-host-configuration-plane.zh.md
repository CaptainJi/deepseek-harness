# Agent Note: trustedHosts 权威可以调用配置面

Status: implemented

[English](2026-08-25-trusted-host-configuration-plane.md) | 中文

> 范围：无认证全接口绑定下，Web 配置面的调用方边界。部分取代 [配置面边界](2026-07-30-config-plane-boundaries.zh.md) 中「仅限回环」的调用方规则；脱敏、修订栅栏与命名空间暴露仍归该 note 与 [插件自有设置表层](2026-08-12-plugin-owned-settings-surface.zh.md)。

## 问题

`dsh web --host 0.0.0.0` 会把局域网 IP 字面量（含 Tailscale CGNAT 的 `100.x`）推导进 `trustedHosts`，因此远端浏览器能打开 GUI、创建会话，并运行会执行 bash 的 agent。同一浏览器对 `settings.describe` 与配置面其余方法仍收到 HTTP 403，因为 [配置面边界](2026-07-30-config-plane-boundaries.zh.md) 在真正的认证层出现之前把这些方法钉在回环。于是 Tailscale 或局域网 URL 上的操作者能跑产品，却无法在该 URL 上配置 API key、权限或预设。

## 决策

**拆分原特权集合。** `dsh-client-connection` 中的 `LOOPBACK_ONLY_METHODS` 只保留主机桌面与主机探测调用：`host.pickDirectory`、`host.openPath`、`settings.openDocument`、`agentPreset.openDocument` 与 `llm.discoverModels`。它们会在宿主显示器上弹出 OS 对话框或打开路径，或以草稿凭据让 Host 对调用方选定的 URL 发起 GET。

**配置面其余方法走 `trustedHosts`。** `settings.describe`/`update`/`replace`/`mutate`、`credentials.describe`/`set`/`unset` 与 `agentPreset.read`/`copy`/`remove` 与 `session.prompt` 一样通过载体权威 fence。未声明的 Host 仍在任何 RPC 之前以 403 应答。该 fence 仍是可达性策略而非认证；绑定 `0.0.0.0` 仍表示对可信网络的暴露。

## 备选方案

**整块配置面继续仅限回环。** 不予采纳：会让 Tailscale／局域网操作者面对可用的 agent 与坏掉的设置页，而同一权威已能通过会话执行 bash。

**先做认证再允许远端设置调用。** 延后：令牌签发与存储是产品表层；本次改动只是让无认证载体与操作者已做出的全接口绑定／信任局域网权威这一决定一致。

**把原生对话框与 `llm.discoverModels` 也放宽到 trusted hosts。** 不予采纳：远端浏览器不得弹出主机本地对话框，局域网调用方也不得把 Host 变成任意 URL 探针。

## 影响

Host 与推导出的局域网 IP 或 `--trusted-host` 条目匹配的浏览器可以渲染并编辑设置页；客户端 settings scope 与欢迎声明对这些权威使用 Host 持久化，而不再落回进程内内存模式。原生打开与目录选择能力仍仅限回环，并通过 `ctx.connection.isLoopback` 对远端页面保持隐藏或禁用。`packages/client/connection/tests/node-half.host.spec.ts` 钉住载体拆分；`apps/web/tests/remote-welcome.e2e.ts` 钉住可信非回环权威下的持久确认。
