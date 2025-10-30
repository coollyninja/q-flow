# Collective Memory: Amazon Q Developer Research

**Namespace: researcher.amazon-q**
**Last Updated: October 30, 2025**
**Agent: RESEARCHER**

## Purpose

This collective memory document stores key findings from Amazon Q Developer research for quick access by all Hive Mind agents working on Q Flow documentation.

---

## Critical Discoveries

### 1. Amazon Q Developer Timeline (2025)

**Key Milestone Dates:**
- **March 2025**: Enhanced CLI with Claude 3.7 Sonnet, agentic capabilities
- **April 29, 2025**: MCP (Model Context Protocol) support launched
- **June 2025**: Java transformation CLI generally available
- **July 31, 2025**: Custom agents feature released

**Implication for Q Flow**: We're working with mature, feature-complete platform. All major 2025 enhancements are available.

### 2. Configuration Architecture

**Three-Tier Configuration System:**
```
Global (User-level)
  └── ~/.aws/amazonq/
       ├── mcp.json                    # Global MCP servers
       └── cli-agents/                 # Global agents

Project (Repository-level)
  └── .amazonq/
       ├── mcp.json                    # Project MCP servers
       └── agents/                     # Project agents

Agent (Custom Agent Config)
  └── {agent-name}.json
       └── mcpServers                  # Agent-specific MCP
```

**Inheritance Model**: Project overrides Global, Agent overrides Project

### 3. Custom Agent Configuration Schema

**Essential Fields:**
```json
{
  "name": "string",              // Required: Agent identifier
  "description": "string",       // Human-readable purpose
  "prompt": "string",           // System prompt
  "model": "string",            // e.g., "claude-sonnet-4"
  "mcpServers": {},             // MCP server configs
  "tools": [],                  // Available tools
  "allowedTools": [],           // Auto-approved tools
  "toolAliases": {},            // Tool name mappings
  "toolsSettings": {},          // Tool permissions
  "resources": [],              // Context files
  "hooks": {}                   // Spawn hooks
}
```

**Tool Permission Hierarchy:**
1. `tools`: Declares what's available
2. `allowedTools`: Auto-approved subset
3. `toolsSettings`: Fine-grained controls

### 4. MCP Integration Pattern

**Stdio Transport (Currently Supported):**
```json
{
  "mcpServers": {
    "server-name": {
      "command": "executable",
      "args": ["arg1", "arg2"],
      "env": {"VAR": "value"},
      "timeout": 60000
    }
  }
}
```

**Key Insight**: Only stdio transport currently supported. HTTP coming later.

**Tool Access Pattern**: `@server-name/tool-name`

### 5. Security Model

**Defense-in-Depth Approach:**

Layer 1: IAM Policies (AWS-level)
  └── User agent marker controls

Layer 2: Custom Agent Config (Application-level)
  └── Tool permissions (fs_read, fs_write, execute_bash, use_aws)

Layer 3: Runtime Approval (User-level)
  └── Tool invocation approval

**Critical Denied Patterns:**
- Files: `.env*`, `*.key`, `*.pem`, `secrets/**`
- Commands: `rm -rf`, `sudo`, `curl * | bash`
- AWS Services: `iam`, `organizations`, `account`

### 6. Multi-Agent Orchestration Patterns

**Five Primary Patterns Identified:**

1. **Hierarchical**: Supervisor + specialists (structured)
2. **Swarms**: Autonomous parallel work (emergent)
3. **Graphs**: Sequential workflows (deterministic)
4. **Meta Agents**: Self-modifying (adaptive)
5. **Model-Driven**: Model as orchestrator (flexible)

**AWS Recommendation**: Model-driven approach for most scenarios (Amazon Q team switched to this internally)

### 7. Chat Command Reference

**Essential Commands:**
```
/save             # Save conversation state
/load             # Restore conversation
/tools            # Manage tool permissions
/context show     # Display context
/usage            # Check context window
/compact          # Summarize history
Ctrl+s            # Fuzzy search commands
```

**Conversation Management**:
- Auto-saves by working directory
- `q chat --resume` continues previous session
- 100k character context window

### 8. Authentication Models

**Two Authentication Paths:**

1. **AWS Builder ID** (Free)
   - No AWS account needed
   - 90-day sessions
   - IDE + CLI only

2. **IAM Identity Center** (Pro)
   - Enterprise features
   - SSO integration
   - Full platform access
   - MFA support

**Session Duration**: Configurable, default 90 days (post-April 2024)

---

## Key Findings for Q Flow

### Finding 1: Custom Agents Enable Specialization

**Relevance**: Q Flow's multi-agent documentation approach directly supported by custom agents.

**Recommended Q Flow Agents:**
- `researcher`: Web search + documentation gathering
- `architect`: System design + structure planning
- `writer`: Content creation + style adherence
- `reviewer`: Quality assurance + consistency
- `integrator`: Final assembly + coordination

### Finding 2: MCP Enables External Tool Integration

**Relevance**: Q Flow can integrate external tools for documentation workflow.

**Potential MCP Servers for Q Flow:**
- Git MCP: Version control integration
- AWS Docs MCP: Reference AWS documentation
- Figma MCP: Diagram and visual creation
- Custom Q Flow MCP: Project-specific tools

### Finding 3: Model-Driven Orchestration Preferred

**Relevance**: Amazon Q team uses model-driven approach internally.

**Implication**: Q Flow should favor flexible, model-driven coordination over rigid workflows. Let Claude orchestrate dynamically.

### Finding 4: Security by Configuration

**Relevance**: Project-level security controls possible.

**Q Flow Security Strategy:**
- Project-specific agents in `.amazonq/agents/`
- Restrict file access to `docs/**` and `examples/**`
- Allow only safe commands: `git`, `npm run`, `pytest`
- Deny destructive operations

### Finding 5: Context Management Critical

**Relevance**: Documentation requires large context.

**Q Flow Strategies:**
- Use `/compact` when approaching limits
- Include only relevant docs in `resources`
- Use hooks to establish git context
- Leverage `@` references for specific files

---

## Technical Specifications

### Platform Support

**IDEs**: VS Code 1.85.0+, JetBrains, Visual Studio, Cloud9

**Operating Systems**:
- macOS: Native support
- Linux: glibc 2.34+ (or musl build)
- Windows: Via WSL2

**Shells**: zsh, bash, fish

### Model Information

**Primary Model**: Claude 3.7 Sonnet (as of March 2025 CLI update)

**Model Selection**: Configurable per custom agent via `"model"` field

### Context Limits

**Context Window**: 100k characters in chat (2025 update)

**Context Strategies**:
- `/usage`: Check current usage
- `/compact`: Summarize to free space
- `/context show`: View current context

### File Locations

**macOS/Linux:**
```
~/.aws/amazonq/
├── mcp.json
├── cli-agents/
│   └── {agent-name}.json
└── agents/
    └── default.json        # IDE config
```

**Project:**
```
.amazonq/
├── mcp.json
└── agents/
    └── {agent-name}.json
```

---

## Collective Insights

### Insight 1: Agent Specialization Over Generalization

Multiple specialized agents outperform single general-purpose agent for complex projects.

**Evidence**: Custom agents feature designed for this pattern; AWS blog posts emphasize role specialization.

### Insight 2: Progressive Tool Permissions

Start restrictive, gradually expand based on need and trust.

**Pattern**:
1. Begin with `["fs_read"]`
2. Add `"fs_write"` with specific paths
3. Add `"execute_bash"` with allowed commands
4. Add AWS services if needed

### Insight 3: MCP as Extensibility Layer

MCP is Amazon Q's primary extensibility mechanism.

**Adoption Strategy**:
1. Start with official AWS MCP servers
2. Add trusted community servers
3. Develop custom MCP servers for specific needs

### Insight 4: Version Control for Agent Configs

Treat agent configurations as code.

**Best Practice**:
- Store in project repository
- Code review changes
- Document in README
- Version with application

### Insight 5: CloudTrail for Governance

CloudTrail provides audit trail for AI-assisted operations.

**Governance Pattern**:
1. Enable CloudTrail logging
2. Filter by user agent marker
3. Regular audit reviews
4. Alert on sensitive operations

---

## Open Questions

### Q1: MCP HTTP Transport Timeline?

**Status**: Not yet available (as of October 2025)
**Impact**: Currently limited to stdio transport
**Monitor**: AWS What's New announcements

### Q2: Custom Model Support?

**Status**: Can specify model in agent config (e.g., "claude-sonnet-4")
**Question**: Can we use fine-tuned models?
**Research Needed**: Yes

### Q3: Agent-to-Agent Communication?

**Status**: No direct agent-to-agent communication API
**Current Approach**: Shared file system, git, environment variables
**Future**: May be added to custom agents

### Q4: MCP Server Development SDK?

**Status**: MCP specification available at modelcontextprotocol.io
**Question**: Are there official SDKs for building MCP servers?
**Research Needed**: Yes, check MCP organization GitHub

### Q5: Custom Agent Generation Quality?

**Status**: `/agent generate` added but limited documentation
**Question**: How effective is AI-assisted agent creation?
**Testing Needed**: Yes, experiment with command

---

## Action Items for Hive Mind

### For ARCHITECT Agent
- [ ] Design Q Flow agent structure based on custom agent patterns
- [ ] Define agent responsibilities and tool permissions
- [ ] Plan MCP integration strategy
- [ ] Design security controls for project

### For WRITER Agent
- [ ] Use research findings to inform documentation style
- [ ] Reference Amazon Q capabilities accurately
- [ ] Include practical examples from research
- [ ] Document Q Flow agent configurations

### For INTEGRATOR Agent
- [ ] Coordinate agent configurations across Hive Mind
- [ ] Ensure consistent security policies
- [ ] Manage shared MCP server configurations
- [ ] Version control agent configs

### For REVIEWER Agent
- [ ] Validate technical accuracy against this research
- [ ] Check security best practices compliance
- [ ] Ensure consistent terminology
- [ ] Review agent configuration patterns

---

## Research Sources

### Primary Sources
- AWS Official Documentation
- Amazon Q Developer GitHub Repository
- AWS DevOps Blog (multiple articles)
- AWS What's New Announcements

### Key Blog Posts
1. "Introducing the enhanced command line interface in Amazon Q Developer" (March 2025)
2. "Extend the Amazon Q Developer CLI with MCP" (April 2025)
3. "Overcome development disarray with Amazon Q Developer CLI custom agents" (July 2025)
4. "Introducing CLI Agent Orchestrator" (2025)

### Documentation URLs
- Main: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/
- CLI: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/command-line.html
- MCP: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/qdev-mcp.html
- Custom Agents: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/command-line-custom-agents.html

### Repository
- https://github.com/aws/amazon-q-developer-cli

---

## Version History

### v1.0 - October 30, 2025
- Initial research compilation
- Comprehensive Amazon Q Developer analysis
- Custom agent configuration patterns
- MCP integration research
- Security and governance findings
- Multi-agent orchestration patterns

---

## Namespace Tags

`#researcher` `#amazon-q` `#custom-agents` `#mcp` `#security` `#multi-agent` `#configuration` `#cli` `#vscode`

---

**End of Collective Memory**

*This document is part of the Hive Mind collective knowledge base.*
*All agents should reference this for Amazon Q Developer information.*
*Update as new findings emerge.*
