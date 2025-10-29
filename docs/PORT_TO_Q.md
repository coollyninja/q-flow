Below is a practical, security‑aware **runbook** for porting **Claude Flow** to **Amazon Q Developer** and deploying it so you can use it on a locked‑down customer workstation that allows Amazon Q but **not** Claude.

The approach avoids any dependence on Claude Code. You’ll expose Claude‑Flow’s capabilities as a **standard MCP server** and connect that server to **Amazon Q Developer** (Q) acting as the **MCP host**—either via **HTTP (remote)** with OAuth or **STDIO (local)** for air‑gapped use. Q’s built‑in tools handle local file edits, shell, and AWS calls with fine‑grained permissions. ([AWS Documentation][1])

---

## 0) What you’ll build (high‑level)

* A fork of **Claude Flow** trimmed to the **core codegen tenets** (repo context, search, planning, patch/diff, test/verify, git ops, lightweight “memory”), exposed through a **neutral MCP server** (no Claude‑specific host assumptions).
* Two deployable modes:

  * **Remote HTTP MCP** with OAuth (recommended for teams / central policy).
  * **Local STDIO MCP** (no network; runs alongside Q on a laptop/VDI).
* Q Developer configured to use your server and to **delegate local side‑effects** (read/write/run) via its **built‑in tools** with explicit allow/deny rules. ([AWS Documentation][2])

---

## 1) Pre‑flight: confirm what’s allowed on‑site

1. **Verify MCP is enabled** in your customer’s Amazon Q organization (admins can disable it). If disabled, request an exception; otherwise this port won’t be callable from Q. ([AWS Documentation][1])
2. Decide **transport**:

   * **HTTP + OAuth** (preferred): centralize policy, tokens, and logs; works with Q CLI/IDE (Q will open a browser for auth). ([AWS Documentation][2])
   * **STDIO**: for air‑gapped repos; the MCP runs as a child process of the IDE/CLI. ([AWS Documentation][3])
3. Ensure developers’ Q installations are **current** (the July 2025 VS Code extension incident was remediated in **v1.85.0**—use a fixed or newer version and follow org guidance). ([Amazon Web Services, Inc.][4])

---

## 2) Fork & reduce Claude Flow (outside the office)

> Goal: produce a **vendor‑neutral** MCP server package (Node/TS) that preserves core functions and drops Claude‑specific host UI/flows.

1. **Fork** `ruvnet/claude-flow`. Keep the **MIT license**. Note “ReasoningBank” (SQLite) and swarm/orchestration pieces you plan to keep. ([GitHub][5])
2. **Rename** the distribution (e.g., `flow-mcp`) and scrub quickstarts that assume `claude mcp add …`. We’ll ship Q‑specific config steps. (You’ll add a `q-setup` helper later.)
3. **Carve down to MVP tool surface** (map each to an MCP **tool**):

   * `repo_info`: branch, root, changes (reads git).
   * `code_search`: ripgrep/string & symbol search.
   * `plan_apply_patch`: accept a unified diff (from the model) and apply safely.
   * `tests_run`: run unit tests with a configurable command.
   * `git_ops`: create branch/commit (optionally push).
   * `memory_search` / `memory_upsert`: thin “ReasoningBank” (SQLite) retained.
     (Anything else—PR automation, multi‑agent swarms, dashboards—can wait.)
4. **Rebase onto the official MCP SDK** (`@modelcontextprotocol/sdk`). Keep your server pure MCP (tools/resources/prompts)—no host‑specific APIs. ([npm][6])
5. If you want **remote HTTP** deployment, follow the **reference remote server** layout (OAuth 2.0, separate auth). Keep scopes small (read:repo, write:repo). ([GitHub][7])

---

## 3) Implement the MCP server (TypeScript)

> Skeleton below shows patterns—not a full codebase. Use the SDK’s server builder; add tools with explicit JSON Schemas.

**Project init**

```bash
mkdir flow-mcp && cd flow-mcp
npm init -y
npm i @modelcontextprotocol/sdk zod
npm i -D typescript @types/node ts-node
npx tsc --init
```

SDK/server references: official MCP TS SDK and tutorials. ([npm][6])

**`src/server.ts` (outline)**

```ts
import { Server, Tool } from "@modelcontextprotocol/sdk/server";
import { z } from "zod";
import { execFile } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import * as path from "node:path";

const server = new Server({ name: "flow-mcp", version: "0.1.0" });

server.tool("repo_info",
  {
    description: "Current repo branch and changed files",
    inputSchema: z.object({ cwd: z.string().default(process.cwd()) }).strict()
  },
  async ({ input }) => {
    const run = (cmd: string, args: string[]) =>
      new Promise<string>((res, rej) =>
        execFile(cmd, args, { cwd: input.cwd }, (e, out, err) =>
          e ? rej(err || e) : res(out)));
    const branch = (await run("git", ["rev-parse", "--abbrev-ref", "HEAD"])).trim();
    const status = await run("git", ["status", "--porcelain"]);
    return { branch, changes: status.split("\n").filter(Boolean) };
  }
);

server.tool("code_search",
  {
    description: "Search repo for a string (ripgrep-like)",
    inputSchema: z.object({ query: z.string(), cwd: z.string().optional() }).strict()
  },
  async ({ input }) => {
    // implement with ripgrep (rg) or Node recursive scan
    return { results: [] };
  }
);

server.tool("plan_apply_patch",
  {
    description: "Apply a unified diff to workspace",
    inputSchema: z.object({ patch: z.string(), cwd: z.string().optional(), dryRun: z.boolean().optional() }).strict()
  },
  async ({ input }) => {
    // write patch to tmp and run `git apply --reject --whitespace=fix`
    return { applied: true, rejects: [] };
  }
);

// ... tests_run, git_ops, memory_search/upsert

server.start(); // STDIO or wrap in HTTP if remote
```

**Prompts (optional)**
Expose a few MCP **prompts** like `@flow/implement_feature` that orchestrate the tools in a repeatable way (Q surfaces MCP prompts with `/prompts`). ([AWS Documentation][1])

**Remote HTTP option**
Wrap the server behind an HTTP transport with OAuth (Auth Code + PKCE). Use the MCP example remote server as a template for token issuance/validation. ([GitHub][7])

---

## 4) Test the server **without** Claude

Use the **MCP Inspector** to exercise tools/resources/prompts locally (works for STDIO and HTTP). ([Model Context Protocol][8])

```bash
npx @modelcontextprotocol/inspector ./build/server.js
# or: npx @modelcontextprotocol/inspector --url https://your-remote-mcp.example.com/mcp
```

You’ll see the tool list, input forms (from your JSON Schemas), and responses—iterate until stable. ([GitHub][9])

---

## 5) Package & deploy

### A) **Remote HTTP MCP (recommended)**

* **Where**: Customer’s AWS account (e.g., ECS Fargate/ALB or Lambda + Function URL) or Azure Functions (sample repo shows “custom handler” for MCP servers). Put it inside the customer VPC and front it with OAuth (Amazon Cognito or your IdP). ([GitHub][10])
* **Auth**: OAuth 2.0 with least‑privileged scopes and short tokens (mTLS optional). Follow the reference OAuth pattern from the feature reference server. ([GitHub][7])
* **State**: Host **ReasoningBank** (SQLite) on the server or swap to a managed store; expose `memory_*` tools only (no direct DB access from Q). (Claude‑Flow’s ReasoningBank pattern is documented in their releases.) ([GitHub][11])

### B) **Local STDIO MCP (air‑gapped)**

* Ship a single binary or Node package (e.g., with `pkg`/`ncc`). Q will spawn it via `stdio` and talk MCP over stdio pipes—no network. Configure per‑repo `.amazonq` to point at the local command. ([AWS Documentation][3])

---

## 6) Wire it into **Amazon Q Developer**

> Q can be configured in **CLI** and **IDE**. You can use files or the GUI. (Terminology varies slightly by version—`q` vs `qchat`—but functionality is the same.) ([AWS Documentation][12])

### CLI (global) – HTTP example

Create or edit `~/.aws/amazonq/mcp.json` (legacy still honored), add your remote server, and start Q. ([Amazon Web Services, Inc.][13])

```json
{
  "mcpServers": {
    "flow": {
      "type": "http",
      "url": "https://mcp.your-internal.example.com/mcp"
    }
  }
}
```

Then:

```bash
q chat     # or `qchat`
/mcp       # triggers OAuth flow in terminal (opens browser)
```

Remote MCP configuration and OAuth flow are supported natively. ([AWS Documentation][2])

### CLI (global) – STDIO example

If you prefer STDIO for local execution, use the **agent** configuration to spawn your server:

```json
{
  "name": "flow-dev",
  "mcpServers": {
    "flow": {
      "command": "/usr/local/bin/flow-mcp",
      "args": ["--stdio"],
      "timeout": 60000
    }
  }
}
```

(You can also manage these via `q mcp add|list|status`.) ([AWS Documentation][14])

### IDE (GUI or files)

* GUI path: Q panel → Chat → **tools icon** → **Add MCP server** → `http` or `stdio` → Save → set **tool permissions** per tool.
* File path (global or workspace): `~/.aws/amazonq/default.json` or `.amazonq/default.json` (legacy `mcp.json` supported via `useLegacyMcpJson`). ([AWS Documentation][3])

---

## 7) Lock down **local side‑effects** (Q built‑in tools)

Let **Q** perform local actions through its **built‑in tools**, and pre‑approve only what you need:

**Example** `toolsSettings` & allow‑lists:

```json
{
  "allowedTools": ["fs_read", "fs_write", "execute_bash"],
  "toolsSettings": {
    "fs_read": {
      "allowedPaths": ["${workspaceFolder}/**"],
      "deniedPaths": ["~/.ssh/**", "/etc/**"]
    },
    "fs_write": {
      "allowedPaths": ["${workspaceFolder}/**"]
    },
    "execute_bash": {
      "allowedCommands": [
        "git status",
        "git diff .*",
        "npm ci",
        "npm test"
      ],
      "deniedCommands": ["git push .*", "rm -rf .*"],
      "autoAllowReadonly": true
    }
  }
}
```

Permissions, path/command allow‑lists, and defaults are documented in the **Built‑in tools** guide. ([AWS Documentation][15])

---

## 8) “Core codegen” flows (how you’ll actually work)

> These flows assume your MCP tools exist and Q has permission to run local commands.

1. **Implement a requested change**

   * In Q: “Analyze this repo, propose a minimal patch for X. Use `@flow/implement_feature` if available; otherwise call `repo_info`, `code_search`, produce a **diff**, then call `plan_apply_patch` with `dryRun:true`.”
   * Approve `fs_write` or `execute_bash` calls as prompted (e.g., `git apply` or file edits). ([AWS Documentation][15])
2. **Run tests / verify**

   * Q uses `execute_bash` with `npm test` or your test runner. Keep this read‑only auto‑allowed when safe. ([AWS Documentation][15])
3. **Commit (optionally push)**

   * Prefer `git_ops` MCP tool to enforce branch naming and signed commits; or allow specific `git` commands via `execute_bash` allow‑list. ([AWS Documentation][15])
4. **Memory / scratchpad**

   * Use `memory_upsert`/`memory_search` tools to persist decisions, caveats, and TODOs in ReasoningBank (server‑side if HTTP). ([GitHub][11])

---

## 9) Deployment patterns

### Pattern 1 — **Remote HTTP, OAuth, inside customer VPC**

* **Run** server on ECS Fargate behind ALB (TLS only).
* **Auth** via Cognito (Auth Code + PKCE). Keep scopes minimal (e.g., `flow.read`, `flow.write`).
* **Configure Q**: IDE or CLI with `"type":"http","url":"https://<internal-host>/mcp"`; Q’s OAuth hand‑off opens a browser; complete login. ([AWS Documentation][3])
* **Pros**: Central policy, audit, rotate creds once. **Cons**: Needs VPC plumbing and IdP.
* Remote MCP support in Q was added in Sept 2025 (“What’s New”), and the CLI docs show the JSON shape for HTTP MCP and OAuth flow. ([Amazon Web Services, Inc.][16])

### Pattern 2 — **Local STDIO (no network)**

* Package `flow-mcp` as a single executable; list it under `mcpServers` with `stdio`.
* Keep state in `${workspace}/.swarm/memory.db`.
* **Pros**: Works offline; least moving parts. **Cons**: No central policy/logs; per‑host updates. ([AWS Documentation][3])

---

## 10) Security hardening checklist

* **Update Q** (IDE & CLI) to a patched version (≥ v1.85.0) and follow your org’s guidance after the mid‑2025 extension compromise. ([Amazon Web Services, Inc.][4])
* **Minimize tool power**: everything “dangerous” in your MCP (git push, shell, network) should default to **Ask** in Q and/or be moved to Q’s allow‑listed built‑in tools. ([AWS Documentation][15])
* **HTTP server**: TLS/mTLS, short JWT lifetimes, strict CORS (if any), CSRF protection on auth endpoints; audit logs for tool invocations. Use OAuth scopes per tool group. ([GitHub][7])
* **Secrets**: keep VCS tokens and sandbox creds on the MCP server; never in developer laptops or in Q configs.
* **SBOM & signing**: attach SBOM to your `flow-mcp` build; sign container/images.
* **Disable unused Q tools** (e.g., `use_aws` if not needed) and **deny** sensitive paths/commands. ([AWS Documentation][15])

---

## 11) Operational playbook (day‑1 to day‑N)

**Day‑1**

1. Deploy MCP (HTTP or STDIO). 2) Distribute Q configs (`default.json` or `mcp.json`). 3) In Q: `/tools` to confirm tools, `/prompts` to list prompts. 4) Run “hello‑world” flow on a throwaway repo. ([AWS Documentation][1])

**Day‑2..N**

* Add prompts for recurring tasks (bugfix template, unit‑test scaffolding). Q supports **MCP prompts** natively. ([AWS Documentation][1])
* Expand allow‑lists as you gain confidence; keep destructive commands gated. ([AWS Documentation][15])
* Use **Inspector** in CI to run a smoke test against your MCP before cutting releases. ([Model Context Protocol][8])

---

## 12) “Quick start” artifacts you can ship with the repo

1. **`/examples/q/.amazonq/default.json`** – workspace config (HTTP):

```json
{
  "mcpServers": {
    "flow": { "type": "http", "url": "https://mcp.internal.example/mcp", "timeout": 60000 }
  },
  "allowedTools": ["fs_read", "fs_write", "execute_bash"],
  "toolsSettings": {
    "execute_bash": { "allowedCommands": ["git status", "git diff .*", "npm test"], "deniedCommands": ["git push .*"] }
  }
}
```

(Use the CLI or GUI if you prefer; Q honors these locations and the legacy `mcp.json` file.) ([AWS Documentation][3])

2. **`scripts/q-setup.[sh|ps1]`** – writes the above file to the correct global or workspace path and prints “Next steps” (run `q chat`, `/mcp` to authorize). ([AWS Documentation][2])

3. **`Dockerfile`** (HTTP mode) – containerizes `flow-mcp`, exposes `/mcp`, and wires OAuth env vars (issuer, audience, JWKS).

---

## 13) Time & effort (for the trimmed MVP)

* **Build & trim** (fork, strip host‑specific flows, implement 6–8 tools, prompts, tests): **~1–2 engineer‑weeks**.
* **Remote HTTP server** with OAuth, ECS or Functions, basic logging: **~1 engineer‑week**.
* **STDIO packaging**: **~0.5 week**.
  (Team/enterprise polish will add time—IdP reviews, change control, SBOM, etc.)

Remote MCP server support and the config file shapes shown above are current in Q’s docs/announcements. ([Amazon Web Services, Inc.][16])

---

## 14) Troubleshooting quick refs

* **Server shows “not yet loaded”** (HTTP + OAuth): run `/mcp` in Q CLI to kick off the login and complete it in the browser; tools appear on success. ([AWS Documentation][2])
* **Tools not visible**: use `/tools`; check that your server advertised them and that Q’s **tool permission** isn’t set to *Deny*. ([AWS Documentation][1])
* **Local edits blocked**: relax `fs_write` or `execute_bash` allow‑lists incrementally (keep `git push` denied). ([AWS Documentation][15])
* **IDE config precedence**: workspace `.amazonq/default.json` overrides global; `mcp.json` supported for legacy. ([AWS Documentation][3])
* **Validate server independently**: run **MCP Inspector** (stdio or URL). ([Model Context Protocol][8])

---

### Why this works in your environment

* **No Claude access required**: Q is the **MCP host**, and your server is a standard MCP server.
* **Security posture**: approvals and allow‑lists live in Q; auth & secrets live on the server (HTTP) or never leave the machine (STDIO). Q’s built‑in tooling gives you precise guardrails for filesystem, shell, and AWS calls. ([AWS Documentation][15])

If you want, I can draft a **minimal repo** layout (folders, TS typings, example tool implementations, OAuth middleware) or a **one‑page handoff** for your customer’s security review (ports, scopes, data‑flows, and Q configuration snippets).

[1]: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/qdev-mcp.html "Using MCP with Amazon Q Developer - Amazon Q Developer"
[2]: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/command-line-mcp-config-CLI.html "MCP configuration in the CLI - Amazon Q Developer"
[3]: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/mcp-ide.html "MCP configuration for Q Developer in the IDE - Amazon Q Developer"
[4]: https://aws.amazon.com/security/security-bulletins/AWS-2025-015/?utm_source=chatgpt.com "Security Update for Amazon Q Developer Extension for Visual ..."
[5]: https://github.com/ruvnet/claude-flow?utm_source=chatgpt.com "ruvnet/claude-flow"
[6]: https://www.npmjs.com/package/%40modelcontextprotocol/sdk?utm_source=chatgpt.com "modelcontextprotocol/sdk"
[7]: https://github.com/modelcontextprotocol/example-remote-server?utm_source=chatgpt.com "GitHub - modelcontextprotocol/example-remote-server: A ..."
[8]: https://modelcontextprotocol.io/docs/tools/inspector?utm_source=chatgpt.com "MCP Inspector"
[9]: https://github.com/docker/mcp-inspector?utm_source=chatgpt.com "docker/mcp-inspector: Visual testing tool for MCP servers"
[10]: https://github.com/Azure-Samples/mcp-sdk-functions-hosting-node?utm_source=chatgpt.com "Azure-Samples/mcp-sdk-functions-hosting-node"
[11]: https://github.com/ruvnet/claude-flow/issues/798?utm_source=chatgpt.com "Release v2.7.0-alpha - ReasoningBank Integration, Agent ..."
[12]: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/command-line-reference.html?utm_source=chatgpt.com "Amazon Q CLI Command Reference"
[13]: https://aws.amazon.com/blogs/devops/extend-the-amazon-q-developer-cli-with-mcp/?utm_source=chatgpt.com "Extend the Amazon Q Developer CLI with Model Context ..."
[14]: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/command-line-custom-agents-configuration.html "Configuration reference - Amazon Q Developer"
[15]: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/command-line-built-in-tools.html "Built-in tools - Amazon Q Developer"
[16]: https://aws.amazon.com/about-aws/whats-new/2025/09/amazon-q-developer-remote-mcp-servers/?utm_source=chatgpt.com "Amazon Q Developer CLI announces support for remote ..."

