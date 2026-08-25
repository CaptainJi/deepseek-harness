# Agent Note: Browser UUID minting on insecure HTTP

Status: implemented

English | [中文](2026-08-19-insecure-http-random-uuid.zh.md)

## Problem

`dsh web --host 0.0.0.0` serves the GUI over plain HTTP on a LAN address. That origin is not a browser secure context, so `crypto.randomUUID` is missing. Settings (`llm.providers`) and the in-app directory picker mint rpcIds through `AbstractApiClient`, which called `crypto.randomUUID` directly and failed before any RPC left the page. Generic Connection RPC already avoided that API; the typed `IApiClient` path did not.

## Decision

`@deepseek-ai/dsh-host-apiproxy/client` owns `randomUuid()`: it uses `crypto.randomUUID` when the function exists and otherwise builds an RFC 4122 version-4 UUID from `crypto.getRandomValues()`, which browsers still expose on insecure HTTP. `AbstractApiClient.mintRpcId` and the Connection generic RPC caller share that helper.

## Alternatives considered

**Require HTTPS or localhost.** Rejected because `--host 0.0.0.0` exists specifically for LAN HTTP, and the operator already opted into that bind.

**Polyfill `crypto.randomUUID` on `window`.** Rejected because it mutates a platform object and still leaves every future call site able to assume a secure-context API.

**Keep separate Connection-only minting.** Rejected because the typed IApiClient is what Settings and the directory picker actually call.

## Consequences

LAN HTTP can load the provider directory, browse workspaces, and call the configuration plane from a `trustedHosts` authority ([trusted-host configuration plane](../architecture/2026-08-25-trusted-host-configuration-plane.md)). Host-desktop open actions and `llm.discoverModels` remain loopback-only; this change does not add authentication. Operators still must treat an unauthenticated `0.0.0.0` bind as a trusted-network exposure.
