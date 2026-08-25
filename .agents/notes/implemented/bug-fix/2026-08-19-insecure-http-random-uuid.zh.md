# Agent Note: 非安全 HTTP 上的浏览器 UUID 签发

Status: implemented

[English](2026-08-19-insecure-http-random-uuid.md) | 中文

## 问题

`dsh web --host 0.0.0.0` 会在局域网地址上以明文 HTTP 提供 GUI。该源不是浏览器安全上下文，因此没有 `crypto.randomUUID`。设置页（`llm.providers`）和应用内目录选择器通过 `AbstractApiClient` 签发 rpcId，而它直接调用 `crypto.randomUUID`，请求尚未离开页面就失败。通用 Connection RPC 已经避开了该 API；带类型的 `IApiClient` 路径没有。

## 决策

`@deepseek-ai/dsh-host-apiproxy/client` 持有 `randomUuid()`：运行时提供 `crypto.randomUUID` 时使用它，否则用 `crypto.getRandomValues()` 构造 RFC 4122 第 4 版 UUID；浏览器在非安全 HTTP 上仍暴露后者。`AbstractApiClient.mintRpcId` 与 Connection 通用 RPC 调用方共用该辅助函数。

## 备选方案

**要求 HTTPS 或 localhost。** 不予采纳，因为 `--host 0.0.0.0` 正是为局域网 HTTP 准备的，操作者已经显式选择了该绑定。

**在 `window` 上 polyfill `crypto.randomUUID`。** 不予采纳，因为它会改写平台对象，而且后续调用点仍可能假定存在仅安全上下文才有的 API。

**继续只在 Connection 内单独签发。** 不予采纳，因为设置页和目录选择器实际调用的是带类型的 IApiClient。

## 影响

局域网 HTTP 可以加载提供方目录、浏览工作区，并由 `trustedHosts` 权威调用配置面（[trusted-host 配置面](../architecture/2026-08-25-trusted-host-configuration-plane.zh.md)）。主机桌面打开操作与 `llm.discoverModels` 仍仅限回环；本次改动不增加认证。操作者仍须把未认证的 `0.0.0.0` 绑定视为对可信网络的暴露。
