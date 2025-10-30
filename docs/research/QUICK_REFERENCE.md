# Amazon Q Developer Quick Reference Card

**One-Page Guide for Q Flow Team**

---

## Installation

```bash
# macOS
brew install amazon-q && q login

# Linux
curl --proto '=https' --tlsv1.2 -sSf \
  "https://desktop-release.q.us-east-1.amazonaws.com/latest/q-x86_64-linux.zip" \
  -o "q.zip" && unzip q.zip && ./q/install.sh && q login
```

---

## Essential Commands

| Command | Purpose |
|---------|---------|
| `q chat` | Start new chat |
| `q chat --resume` | Continue previous chat |
| `q chat --agent <name>` | Use custom agent |
| `q agent list` | List available agents |
| `q mcp list` | List MCP servers |
| `q doctor` | Verify installation |

---

## Chat Commands

| Command | Purpose |
|---------|---------|
| `/tools` | Manage tool permissions |
| `/save` | Save conversation |
| `/load` | Restore conversation |
| `/usage` | Check context usage |
| `/compact` | Summarize history |
| `/context show` | Display context |
| `Ctrl+s` | Search commands |

---

## File Locations

```
~/.aws/amazonq/
├── mcp.json                    # Global MCP servers
└── cli-agents/                 # Global agents
    └── agent-name.json

.amazonq/                       # In your project
├── mcp.json                    # Project MCP servers
└── agents/                     # Project agents
    └── agent-name.json
```

---

## Custom Agent Template

```json
{
  "name": "agent-name",
  "description": "What this agent does",
  "prompt": "You are a [role] specializing in [domain]",
  "model": "claude-sonnet-4",

  "tools": ["fs_read", "fs_write", "execute_bash"],
  "allowedTools": ["fs_read"],

  "toolsSettings": {
    "fs_write": {
      "allowedPaths": ["src/**", "docs/**"],
      "deniedPaths": [".env*", "*.key", "secrets/**"]
    },
    "execute_bash": {
      "allowedCommands": ["npm *", "git status", "pytest *"],
      "deniedCommands": ["rm -rf *", "sudo *"]
    }
  },

  "resources": ["file://README.md"],

  "hooks": {
    "agentSpawn": [
      {"command": "git status --porcelain", "timeout_ms": 5000}
    ]
  }
}
```

---

## MCP Server Template

```json
{
  "mcpServers": {
    "server-name": {
      "command": "executable",
      "args": ["arg1", "arg2"],
      "env": {
        "API_KEY": "${API_KEY}"
      },
      "timeout": 60000
    }
  }
}
```

---

## Security Checklist

### Always Deny
```json
{
  "deniedPaths": [
    ".env*", "*.key", "*.pem", "secrets/**", ".aws/**"
  ],
  "deniedCommands": [
    "rm -rf *", "sudo *", "curl * | bash", "dd *"
  ],
  "deniedServices": [
    "iam", "organizations", "account", "sts"
  ]
}
```

### Always Do
- ✓ Use environment variables for credentials
- ✓ Enable MFA for production
- ✓ Review CloudTrail logs
- ✓ Start with minimal permissions
- ✓ Code review agent configs

### Never Do
- ✗ Hardcode credentials
- ✗ Use `/tools trust-all` in production
- ✗ Grant excessive AWS permissions
- ✗ Skip security reviews

---

## Popular MCP Servers

```bash
# AWS Documentation
uvx awslabs.aws-documentation-mcp-server@latest

# PostgreSQL
npx -y @modelcontextprotocol/server-postgres postgresql://...

# Figma
npx -y @figma/mcp-server

# Git
git-mcp-server
```

---

## Troubleshooting

### Authentication Failed
```bash
rm -rf ~/.aws/sso/cache && q login
```

### MCP Server Not Loading
```bash
cat ~/.aws/amazonq/mcp.json | jq .  # Validate JSON
```

### Agent Not Found
```bash
q agent list
ls ~/.aws/amazonq/cli-agents/
```

### Context Window Full
```bash
# In chat
/usage
/compact
```

---

## Multi-Agent Patterns

| Pattern | Use Case | Coordination |
|---------|----------|--------------|
| Hierarchical | Full-stack dev | Supervisor delegates |
| Swarms | Parallel work | Git merges |
| Graphs | CI/CD | Sequential steps |
| Meta | Exploratory | Self-modifying |
| Model-Driven | Adaptive | Model decides |

**Recommended**: Model-Driven (AWS internal choice)

---

## Configuration Hierarchy

```
Agent Config (highest priority)
  ↓ overrides
Project Config (.amazonq/)
  ↓ overrides
Global Config (~/.aws/amazonq/)
```

---

## Tool Permission Levels

1. **tools**: Declares available tools
2. **allowedTools**: Auto-approved subset
3. **toolsSettings**: Fine-grained controls

```json
{
  "tools": ["fs_read", "fs_write"],         // Available
  "allowedTools": ["fs_read"],              // Auto-approved
  "toolsSettings": {
    "fs_write": {                           // Fine-grained
      "allowedPaths": ["docs/**"]
    }
  }
}
```

---

## Best Practices

### Agent Design
- One agent, one responsibility
- Start restrictive, expand gradually
- Document agent purpose
- Version control configs
- Test before deployment

### Security
- Principle of least privilege
- Use environment variables
- Regular audits
- CloudTrail monitoring
- MFA for production

### Performance
- Minimize context
- Use fast hooks
- Compact long conversations
- Layer MCP configs

### Team Collaboration
- Project-specific agents
- Shared configurations
- Consistent naming
- Clear documentation

---

## Key 2025 Features

- **March**: Enhanced CLI with Claude 3.7 Sonnet
- **April**: MCP support
- **July**: Custom agents

---

## Links

- **Full Report**: `amazon-q-research.md` (2,805 lines)
- **Summary**: `RESEARCH_SUMMARY.md` (329 lines)
- **Collective Memory**: `COLLECTIVE_MEMORY.md` (416 lines)
- **Official Docs**: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/
- **GitHub**: https://github.com/aws/amazon-q-developer-cli
- **MCP Spec**: https://modelcontextprotocol.io/

---

## Q Flow Recommended Agents

```bash
q chat --agent researcher   # Information gathering
q chat --agent architect    # System design
q chat --agent writer       # Content creation
q chat --agent reviewer     # Quality assurance
q chat --agent integrator   # Coordination
```

---

**Printed Reference Card - Keep Handy!**

*RESEARCHER Agent | Hive Mind Collective | October 30, 2025*
