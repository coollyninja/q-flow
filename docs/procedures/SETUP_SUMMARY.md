# Amazon Q Developer Setup - Quick Reference Card

**One-page reference for the complete setup documentation**

---

## 📚 Documentation Suite

| Document | Purpose | Time | Audience |
|----------|---------|------|----------|
| **[QUICK_START.md](./QUICK_START.md)** | Fast-track setup | 45 min | Experienced devs |
| **[AMAZON_Q_SETUP.md](./AMAZON_Q_SETUP.md)** | Complete guide | 60 min | Beginners |
| **[setup-flow-diagram.md](./setup-flow-diagram.md)** | Visual diagrams | N/A | Visual learners |
| **[README.md](./README.md)** | Documentation index | 5 min | All users |

---

## 🚀 Quick Setup Commands

```bash
# 1. Install Q CLI
curl -o- https://q.aws.dev/install.sh | bash
export PATH="$HOME/.q/bin:$PATH"

# 2. Authenticate
q login

# 3. Install VS Code extension
code --install-extension amazonwebservices.amazon-q-vscode

# 4. Setup project
mkdir -p ~/projects/q-flow && cd ~/projects/q-flow
mkdir -p src/{agents/presets,flows,tools} docs tests .vscode output

# 5. Install MCP servers
npm install -g @modelcontextprotocol/sdk @mcp/git-server @mcp/filesystem-server
q mcp add --name git --command git-mcp-server --scope workspace
q mcp add --name filesystem --command filesystem-mcp-server --scope workspace

# 6. Validate setup
curl -o validate.sh https://raw.github.com/.../validate-setup.sh
chmod +x validate.sh && ./validate.sh
```

---

## 🎯 Critical Files to Create

### 1. VS Code Settings (`.vscode/settings.json`)
```json
{
  "amazonQ.telemetry": true,
  "amazonQ.experimentalFeatures": {
    "customAgents": true,
    "mcpIntegration": true
  }
}
```

### 2. Planner Agent (`src/agents/presets/planner.q-agent.json`)
```json
{
  "name": "QFlow Planner",
  "systemPrompt": "You are a software planning expert.",
  "tools": {
    "allowedTools": ["fs_read", "@git/git_status"],
    "deniedTools": ["fs_write"]
  }
}
```

### 3. First Flow (`src/flows/hello-world.q-flow.yaml`)
```yaml
id: flow_hello_world
name: Hello World Flow
nodes:
  - id: plan
    type: Plan
    agentPreset: planner
policies:
  toolTrust: [fs_read, "@git/*"]
```

---

## ✅ Validation Checklist

```bash
# Run all checks
node --version        # >= 18.0.0
npm --version         # >= 9.0.0
q --version           # Installed
q whoami              # Authenticated
q mcp list            # 2+ servers
q agent list          # Agents registered
code --version        # VS Code installed
```

---

## 🔧 Essential Commands

```bash
# Authentication
q login && q whoami

# Agent operations
q agent register src/agents/presets/planner.q-agent.json
q agent list

# MCP operations
q mcp list
q mcp test git

# Chat operations
q chat --no-interactive "Your prompt"
q chat --agent src/agents/presets/coder.q-agent.json

# Code operations
q review src/
q doc src/
q test generate src/example.js
```

---

## 🐛 Quick Troubleshooting

| Problem | Fix |
|---------|-----|
| Q CLI not found | `export PATH="$HOME/.q/bin:$PATH"` |
| Auth failed | `q logout && q login` |
| MCP error | `q mcp remove <name> && q mcp add ...` |
| VS Code disconnected | `Cmd/Ctrl+Shift+P` → "Reload Window" |

---

## 📖 Learning Paths

**New to Amazon Q?**
→ Read [AMAZON_Q_SETUP.md](./AMAZON_Q_SETUP.md)

**Experienced developer?**
→ Follow [QUICK_START.md](./QUICK_START.md)

**Visual learner?**
→ Review [setup-flow-diagram.md](./setup-flow-diagram.md)

---

## 🎓 What You'll Learn

1. ✓ Install and configure Amazon Q Developer
2. ✓ Set up VS Code for Q Flow development
3. ✓ Create and register custom agents
4. ✓ Install and configure MCP servers
5. ✓ Build your first Q Flow
6. ✓ Test and validate your setup
7. ✓ Troubleshoot common issues

---

## 📦 What You'll Build

- **4 Custom Agents:** Planner, Coder, Tester, Reviewer
- **4+ MCP Servers:** Git, Filesystem, HTTP, Q Flow custom
- **1 Complete Flow:** Hello World workflow
- **VS Code Workspace:** Fully configured environment
- **Test Suite:** Unit, integration, E2E tests

---

## 🔗 Key Resources

- [Amazon Q Developer Docs](https://docs.aws.amazon.com/amazonq/)
- [Q CLI Reference](https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/command-line-reference.html)
- [MCP Specification](https://modelcontextprotocol.io/)
- [Q Flow Design Spec](../DESIGN_SPEC.md)

---

## 📊 Time Breakdown

| Phase | Time |
|-------|------|
| Prerequisites | 5 min |
| Installation | 10 min |
| Authentication | 5 min |
| VS Code Setup | 10 min |
| MCP Servers | 10 min |
| Custom Agents | 15 min |
| First Flow | 10 min |
| Testing | 5 min |
| **Total** | **~60 min** |

---

## 🎯 Success Criteria

After completing setup, you should be able to:

- ✓ Run `q whoami` successfully
- ✓ See 4+ MCP servers in `q mcp list`
- ✓ Have 4 custom agents registered
- ✓ Execute a simple Q Flow
- ✓ Pass validation script checks
- ✓ Generate code with Amazon Q

---

**Ready to start? Pick your path and dive in!**

See [README.md](./README.md) for detailed document descriptions.
