# Agent Note: Trusted-host authorities may call the configuration plane

Status: implemented

English | [中文](2026-08-25-trusted-host-configuration-plane.zh.md)

> Scope: caller boundary for the web configuration plane on an unauthenticated all-interfaces bind. Partially supersedes the loopback-only caller rule in [config-plane boundaries](2026-07-30-config-plane-boundaries.md); redaction, revision fencing, and namespace exposure stay with that note and [plugin-owned settings surface](2026-08-12-plugin-owned-settings-surface.md).

## Problem

`dsh web --host 0.0.0.0` derives LAN IP literals (including Tailscale CGNAT addresses such as `100.x`) into `trustedHosts`, so a remote browser can open the GUI, create sessions, and run agents that execute bash. The same browser still received HTTP 403 on `settings.describe` and the rest of the configuration plane, because [config-plane boundaries](2026-07-30-config-plane-boundaries.md) pinned those methods to loopback until a real authentication layer existed. Operators on a Tailscale or LAN URL therefore could run the product but could not configure API keys, permissions, or presets from that URL.

## Decision

**Split the old privileged set.** `LOOPBACK_ONLY_METHODS` in `dsh-client-connection` keeps only host-desktop and host-probe calls: `host.pickDirectory`, `host.openPath`, `settings.openDocument`, `agentPreset.openDocument`, and `llm.discoverModels`. Those open OS dialogs or paths on the host display, or make the host fetch a caller-chosen URL with a draft credential.

**The rest of the configuration plane rides `trustedHosts`.** `settings.describe`/`update`/`replace`/`mutate`, `credentials.describe`/`set`/`unset`, and `agentPreset.read`/`copy`/`remove` pass the carrier authority fence like `session.prompt`. An undeclared Host still answers 403 before any RPC. The fence remains reachability policy, not authentication; binding `0.0.0.0` is still a trusted-network exposure.

## Alternatives considered

**Keep the whole configuration plane loopback-only.** Rejected: it leaves Tailscale and LAN operators with a working agent and a broken settings page, while the same authority already runs bash through sessions.

**Require authentication before any remote settings call.** Deferred: token minting and storage are product surface; this change aligns the unauthenticated carrier with the trust decision the operator already made by binding all interfaces and trusting LAN authorities.

**Widen native dialogs and `llm.discoverModels` to trusted hosts.** Rejected: a remote browser must not pop host-local dialogs, and a LAN caller must not turn the host into an arbitrary URL probe.

## Consequences

A browser whose Host matches a derived LAN IP or `--trusted-host` entry can render and edit the settings page; client settings scopes and the welcome notice use Host persistence for those authorities rather than process-local memory mode. Native open and directory-picker affordances stay loopback-only and remain hidden or disabled for remote pages through `ctx.connection.isLoopback`. Tests in `packages/client/connection/tests/node-half.host.spec.ts` pin the carrier split; `apps/web/tests/remote-welcome.e2e.ts` pins durable acknowledgement from a trusted non-loopback authority.
