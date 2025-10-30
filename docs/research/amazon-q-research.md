# Amazon Q Developer Research Report

**Research Agent: RESEARCHER**
**Date: October 30, 2025**
**Project: Q Flow Documentation**

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Amazon Q Developer Overview](#amazon-q-developer-overview)
3. [VS Code Extension](#vs-code-extension)
4. [CLI Capabilities](#cli-capabilities)
5. [Model Context Protocol (MCP) Integration](#model-context-protocol-mcp-integration)
6. [Custom Agent Configuration](#custom-agent-configuration)
7. [Multi-Agent Workflow Patterns](#multi-agent-workflow-patterns)
8. [Security and Governance](#security-and-governance)
9. [Installation and Setup](#installation-and-setup)
10. [Best Practices](#best-practices)
11. [Official Documentation Links](#official-documentation-links)

---

## Executive Summary

Amazon Q Developer is AWS's AI-powered assistant for software development, available as a VS Code extension and CLI tool. In 2025, it has evolved significantly with enhanced agentic capabilities powered by Anthropic's Claude 3.7 Sonnet, Model Context Protocol (MCP) integration for extensibility, and custom agent configuration for specialized workflows.

**Key Capabilities:**
- Agentic chat experience with file read/write, AWS API access, and tool orchestration
- MCP integration enabling connection to external tools and data sources
- Custom agent configuration for specialized development workflows
- Multi-agent orchestration patterns for complex tasks
- Enterprise-grade security and governance controls

**Timeline of Major Updates (2025):**
- **March 2025**: Enhanced CLI agent with advanced agentic capabilities
- **April 2025**: MCP support added to CLI
- **June 2025**: Java transformation CLI became generally available
- **July 2025**: Custom agents feature announced

---

## Amazon Q Developer Overview

### What is Amazon Q Developer?

Amazon Q Developer is an AI-powered assistant designed to accelerate software development through:

- **Code Generation**: Natural language to code translation
- **Code Explanation**: Instant explanations for complex code blocks
- **Code Refactoring**: AI-powered suggestions to enhance readability and performance
- **Error Detection**: Automated detection with fix recommendations
- **Security Analysis**: Vulnerability scanning and remediation
- **AWS Optimization**: Suggestions tailored to AWS environments

### Available Tiers

1. **Amazon Q Developer Free**
   - Authentication via AWS Builder ID (no AWS account required)
   - Available in IDE and command line
   - Basic features and capabilities

2. **Amazon Q Developer Pro**
   - Authentication via IAM Identity Center
   - Enterprise controls and management
   - Advanced features and higher usage limits
   - Available across AWS Management Console, IDEs, and CLI

### Supported Platforms

**IDEs:**
- Visual Studio Code
- JetBrains IDEs
- Visual Studio
- AWS Cloud9

**Command Line:**
- macOS
- Linux (Ubuntu, Debian, AppImage, musl builds)
- Windows (via WSL2)

**Shells:**
- zsh
- bash
- fish

---

## VS Code Extension

### Installation

**Prerequisites:**
- Visual Studio Code 1.85.0 or later

**Installation Steps:**

1. Open VS Code Extensions marketplace
2. Search for "Amazon Q"
3. Verify publisher is "Amazon Web Services"
4. Click "Install"

**Post-Installation:**
- Amazon Q icon appears in the left sidebar
- Click icon to open chat interface
- Status indicator appears in bottom status bar

### Authentication Options

#### AWS Builder ID (Free)

1. Select "Use for free" in the Amazon Q extension
2. Choose "Continue"
3. At prompt "Confirm Code for AWS Builder ID", choose "Proceed to Browser"
4. Browser opens with authorization request
5. Click "Allow" to authorize the extension
6. Return to VS Code - authentication complete

#### IAM Identity Center (Pro)

1. Select "Sign in with IAM Identity Center"
2. Enter your organization's start URL
3. Complete authentication in browser
4. Session lasts 90 days by default (configurable)

### Key Features

#### Code Actions Menu

Right-click on selected code to access:
- **Explain**: Get detailed explanations of code functionality
- **Refactor**: Receive refactoring suggestions
- **Fix**: Identify and fix issues
- **Optimize**: Performance optimization suggestions
- **Generate Tests**: Automatic test generation
- **Send to Prompt**: Add code to chat context
- **Inline Chat**: Chat directly in editor

#### Inline Code Suggestions

- Real-time code completions as you type
- Context-aware suggestions based on project
- Supports 100+ programming languages

#### Chat Interface

- **Context Control**: Use `@` to reference classes, functions, variables
- **Context Size**: Up to 100k characters
- **Conversation History**: Persists across IDE sessions
- **Search**: Search through conversation history
- **Export**: Export conversations as markdown
- **Image Support**: Can analyze images and screenshots

#### Language Support (2025)

Added support for:
- Dart, Go, Kotlin, PHP, Ruby, Rust, Scala
- Bash, PowerShell
- CloudFormation, Terraform
- Plus many more popular languages

#### MCP Integration in IDE

Configure MCP servers in `~/.aws/amazonq/agents/default.json` to extend capabilities with external tools and data sources.

### Security Update

**Important**: Version 1.84.0 was removed due to a security issue. Ensure you're using version 1.85.0 or later.

---

## CLI Capabilities

### Installation

#### macOS
```bash
brew install amazon-q
```

Or download the DMG from AWS and enable shell integrations.

#### Linux

**Ubuntu/Debian:**
```bash
curl --proto '=https' --tlsv1.2 -sSf \
  "https://desktop-release.q.us-east-1.amazonaws.com/latest/q-x86_64-linux.zip" \
  -o "q.zip"
unzip q.zip
./q/install.sh
```

**Older Linux distributions (glibc < 2.34):**
```bash
curl --proto '=https' --tlsv1.2 -sSf \
  "https://desktop-release.q.us-east-1.amazonaws.com/latest/q-x86_64-linux-musl.zip" \
  -o "q.zip"
unzip q.zip
./q/install.sh
```

#### Windows

Use WSL2 and follow Linux installation instructions.

#### Post-Installation Setup

```bash
# Authenticate
q login

# Verify installation
q doctor

# Start chatting
q chat
```

### Core Commands

#### q chat - Agentic Chat Interface

The primary interface for conversational development:

```bash
# Start new chat
q chat

# Resume previous chat for current directory
q chat --resume

# Use specific custom agent
q chat --agent front-end
q chat --agent back-end
```

**Chat Commands:**

| Command | Description |
|---------|-------------|
| `/save` | Explicitly save current conversation state |
| `/load` | Restore previously saved conversation |
| `/tools` | Manage tool permissions |
| `/tools trust-all` | Auto-approve all tools (avoid in production) |
| `/acceptall` | Accept all proposed changes |
| `/context show` | Display current context |
| `/context show --expand` | Detailed context information |
| `/usage` | Show context window usage estimate |
| `/compact` | Summarize conversation history |
| `Ctrl + s` | Fuzzy search for slash commands |

#### q mcp - MCP Server Management

Manage Model Context Protocol server configurations:

```bash
# List configured MCP servers
q mcp list

# Other subcommands for managing MCP configuration
q mcp [add|remove|update]
```

#### q agent - Custom Agent Management

Work with custom agents:

```bash
# Generate new custom agent with AI assistance
q agent generate

# List available custom agents
q agent list

# Use specific agent
q chat --agent <agent-name>
```

### Agentic Capabilities

Amazon Q Developer CLI can autonomously:

1. **Read and Write Files**: Access local file system with permission
2. **Execute Commands**: Run system commands and tools
3. **Query AWS Resources**: Interact with AWS services via AWS CLI
4. **Generate Code**: Create new files and code structures
5. **Test Code**: Run tests and analyze results
6. **Debug Issues**: Iteratively adjust based on feedback
7. **Use System Tools**: Leverage compilers, package managers, etc.

### Context Management

**Automatic Context Hooks:**
- Dynamically add relevant context based on conversation
- Working directory awareness
- Git repository integration
- Project structure understanding

**Conversation Persistence:**
- Conversations automatically saved by working directory
- Resume previous conversations when returning to project
- Search and export conversation history

### Completions and Suggestions

- Inline completions for hundreds of popular CLIs
- Supported CLIs: git, npm, docker, aws, kubectl, terraform, and more
- Suggestions appear as you type
- Tab to accept completions

---

## Model Context Protocol (MCP) Integration

### What is MCP?

Model Context Protocol is an open standard (proposed by Anthropic) that:
- Standardizes how AI models access external tools and data sources
- Enables secure, structured communication between AI and external systems
- Supports extensibility without custom integration code
- Promotes ecosystem interoperability

### Timeline

- **April 29, 2025**: MCP support announced for Amazon Q Developer CLI
- **June 13, 2025**: MCP features made available in IDE integrations

### Architecture

**Components:**
1. **MCP Host**: Amazon Q Developer (CLI or IDE)
2. **MCP Client**: Connection handler within Q Developer
3. **MCP Server**: External service providing tools/resources
4. **Transport Layer**: stdio (CLI) or HTTP (planned)
5. **Data Sources**: Local or remote services

### Configuration

#### CLI Configuration

**Global Configuration:**
`~/.aws/amazonq/mcp.json` - Applies to all workspaces

**Workspace Configuration:**
`.amazonq/mcp.json` - Specific to current workspace

#### IDE Configuration

**Location:** `~/.aws/amazonq/agents/default.json`

### MCP Configuration Schema

#### Stdio Transport (Currently Supported)

```json
{
  "mcpServers": {
    "server-name": {
      "command": "executable-command",
      "args": ["arg1", "arg2"],
      "env": {
        "API_KEY": "value",
        "ENV_VAR": "value"
      },
      "timeout": 60000
    }
  }
}
```

**Configuration Fields:**

| Field | Required | Type | Description |
|-------|----------|------|-------------|
| `command` | Yes | string | Shell command to launch MCP server |
| `args` | No | array | Command-line arguments in order |
| `env` | No | object | Environment variables for server |
| `timeout` | No | number | Response timeout in ms (default: 60000) |

#### HTTP Transport Configuration

```json
{
  "mcpServers": {
    "remote-server": {
      "url": "https://api.example.com/mcp",
      "authentication": {
        "type": "oauth",
        "credentials": {
          "clientId": "...",
          "clientSecret": "..."
        }
      },
      "timeout": 60000
    }
  }
}
```

### Example Configurations

#### AWS Documentation MCP Server

```json
{
  "mcpServers": {
    "aws-docs": {
      "command": "uvx",
      "args": ["awslabs.aws-documentation-mcp-server@latest"],
      "timeout": 30000
    }
  }
}
```

#### Git MCP Server

```json
{
  "mcpServers": {
    "git": {
      "command": "git-mcp-server",
      "args": [],
      "timeout": 30000
    }
  }
}
```

#### PostgreSQL MCP Server

```json
{
  "mcpServers": {
    "postgres": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres",
               "postgresql://localhost/mydb"],
      "env": {
        "PGUSER": "user",
        "PGPASSWORD": "password"
      }
    }
  }
}
```

#### Figma MCP Server

```json
{
  "mcpServers": {
    "figma": {
      "command": "npx",
      "args": ["-y", "@figma/mcp-server"],
      "env": {
        "FIGMA_ACCESS_TOKEN": "your-token"
      }
    }
  }
}
```

### Tool Management

**Discovery:**
```bash
# In q chat, list all available tools
/tools
```

**Tool Approval Modes:**

1. **Auto-approved**: Run without user confirmation
2. **Requires approval**: User must approve before execution
3. **Dangerous**: Flagged as potentially risky

**Trust Management:**
```bash
# Trust all tools (use cautiously)
/tools trust-all

# Manage individual tool permissions
/tools
```

### Use Cases

1. **Database Integration**
   - Query databases directly from chat
   - Generate SQL from schema inspection
   - Database documentation generation

2. **Design Systems**
   - Import Figma designs
   - Generate UI components from designs
   - Synchronize design tokens

3. **Project Management**
   - Jira integration for task management
   - Create/update issues from chat
   - Link code changes to tickets

4. **Cloud Resources**
   - Query AWS resources
   - Infrastructure management
   - Log analysis and monitoring

5. **Version Control**
   - Advanced git operations
   - Repository analysis
   - Automated commit workflows

### Best Practices

1. **Server Selection**: Use official MCP servers from trusted sources
2. **Credential Management**: Store sensitive credentials in environment variables
3. **Timeout Configuration**: Set appropriate timeouts based on server response time
4. **Progressive Loading**: Servers load in background to avoid blocking
5. **Tool Permissions**: Review tool permissions before auto-approving
6. **Organizational Controls**: Disable MCP in console if not needed for organization

---

## Custom Agent Configuration

### Overview

Custom agents allow you to:
- Specialize Q Developer for specific workflows
- Control which tools agents can access
- Define agent behavior with prompts
- Configure permissions and constraints
- Share configurations across teams

**Announced:** July 31, 2025

### Configuration Locations

**Global Agents:**
`~/.aws/amazonq/cli-agents/` - Available across all projects

**Project-Specific Agents:**
`.amazonq/agents/` - Available only in project directory and subdirectories

### Configuration Schema

```json
{
  "name": "agent-identifier",
  "description": "Human-readable explanation of agent's purpose",
  "prompt": "High-level context for the agent (system prompt)",
  "model": "claude-sonnet-4",

  "mcpServers": {
    "server-name": {
      "command": "command",
      "args": []
    }
  },

  "tools": [
    "fs_read",
    "fs_write",
    "execute_bash",
    "@server-name/tool-name"
  ],

  "allowedTools": [
    "fs_read",
    "@server-name/tool-name"
  ],

  "toolAliases": {
    "@git/git_status": "status",
    "@git/git_log": "log"
  },

  "toolsSettings": {
    "fs_write": {
      "allowedPaths": ["src/**", "tests/**", "*.md"],
      "deniedPaths": [".env", "secrets/**"]
    },
    "fs_read": {
      "allowedPaths": ["**/*"],
      "deniedPaths": [".env", "*.key", "*.pem"]
    },
    "execute_bash": {
      "allowedCommands": ["npm *", "git *", "pytest *"],
      "deniedCommands": ["rm -rf", "dd *"],
      "allowReadOnly": true
    },
    "use_aws": {
      "allowedServices": ["s3", "lambda", "dynamodb"],
      "deniedServices": ["iam", "organizations"]
    }
  },

  "resources": [
    "file://README.md",
    "file://CONTRIBUTING.md",
    "file://docs/architecture.md"
  ],

  "hooks": {
    "agentSpawn": [
      {
        "command": "git status --porcelain",
        "timeout_ms": 5000
      },
      {
        "command": "git branch --show-current",
        "timeout_ms": 3000
      }
    ]
  }
}
```

### Configuration Fields Reference

| Field | Type | Description |
|-------|------|-------------|
| `name` | string | Agent identifier (required) |
| `description` | string | Human-readable purpose |
| `prompt` | string | System prompt for agent behavior |
| `model` | string | Model to use (e.g., "claude-sonnet-4") |
| `mcpServers` | object | MCP server configurations |
| `tools` | array | All potential tools available |
| `allowedTools` | array | Tools that run without confirmation |
| `toolAliases` | object | Alternative names for tools |
| `toolsSettings` | object | Tool-specific permissions |
| `resources` | array | Files to include in context |
| `hooks` | object | Commands to run on agent spawn |

### Example Configurations

#### 1. Front-End Development Agent

```json
{
  "name": "front-end",
  "description": "Front-end development with React and Figma integration",
  "prompt": "You are a front-end development expert specializing in React, TypeScript, and modern CSS. You integrate designs from Figma and write clean, accessible code following best practices.",
  "model": "claude-sonnet-4",

  "mcpServers": {
    "figma": {
      "command": "npx",
      "args": ["-y", "@figma/mcp-server"],
      "env": {
        "FIGMA_ACCESS_TOKEN": "${FIGMA_TOKEN}"
      }
    }
  },

  "tools": [
    "fs_read",
    "fs_write",
    "execute_bash",
    "@figma/get_design",
    "@figma/get_components"
  ],

  "allowedTools": [
    "fs_read",
    "@figma/get_design"
  ],

  "toolsSettings": {
    "fs_write": {
      "allowedPaths": [
        "src/components/**",
        "src/styles/**",
        "src/assets/**",
        "*.tsx",
        "*.css"
      ],
      "deniedPaths": [
        "src/api/**",
        ".env*"
      ]
    },
    "execute_bash": {
      "allowedCommands": [
        "npm run *",
        "npm install *",
        "npm test"
      ]
    }
  },

  "resources": [
    "file://src/components/README.md",
    "file://STYLE_GUIDE.md"
  ]
}
```

Usage:
```bash
q chat --agent front-end
```

#### 2. Back-End Development Agent

```json
{
  "name": "back-end",
  "description": "Back-end development with Python, SQL, and AWS",
  "prompt": "You are a back-end development expert specializing in Python, FastAPI, PostgreSQL, and AWS services. You write secure, scalable APIs with proper error handling and testing.",
  "model": "claude-sonnet-4",

  "mcpServers": {
    "postgres": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres",
               "${DATABASE_URL}"]
    }
  },

  "tools": [
    "fs_read",
    "fs_write",
    "execute_bash",
    "use_aws",
    "@postgres/query",
    "@postgres/describe_table"
  ],

  "allowedTools": [
    "fs_read",
    "@postgres/describe_table"
  ],

  "toolsSettings": {
    "fs_write": {
      "allowedPaths": [
        "src/api/**",
        "src/models/**",
        "tests/**",
        "*.py"
      ]
    },
    "execute_bash": {
      "allowedCommands": [
        "pytest *",
        "python -m *",
        "pip install *"
      ]
    },
    "use_aws": {
      "allowedServices": [
        "s3",
        "lambda",
        "dynamodb",
        "rds",
        "secretsmanager"
      ],
      "deniedServices": [
        "iam",
        "organizations"
      ]
    }
  },

  "resources": [
    "file://API_SPEC.md",
    "file://DATABASE_SCHEMA.sql"
  ],

  "hooks": {
    "agentSpawn": [
      {
        "command": "git status --porcelain",
        "timeout_ms": 5000
      }
    ]
  }
}
```

Usage:
```bash
q chat --agent back-end
```

#### 3. Code Review Agent

```json
{
  "name": "code-review",
  "description": "Code review specialist focusing on quality, security, and best practices",
  "prompt": "You are a senior software engineer conducting code reviews. Focus on code quality, security vulnerabilities, performance issues, maintainability, and adherence to best practices. Provide constructive feedback with specific suggestions.",
  "model": "claude-sonnet-4",

  "tools": [
    "fs_read",
    "execute_bash"
  ],

  "allowedTools": [
    "fs_read"
  ],

  "toolsSettings": {
    "execute_bash": {
      "allowedCommands": [
        "git diff *",
        "git log *",
        "npm test",
        "pytest *",
        "eslint *"
      ],
      "allowReadOnly": true
    }
  },

  "resources": [
    "file://CONTRIBUTING.md",
    "file://CODE_STANDARDS.md"
  ],

  "hooks": {
    "agentSpawn": [
      {
        "command": "git diff --cached",
        "timeout_ms": 5000
      }
    ]
  }
}
```

Usage:
```bash
q chat --agent code-review
```

#### 4. AWS Infrastructure Agent

```json
{
  "name": "aws-infra",
  "description": "AWS infrastructure specialist for CloudFormation, CDK, and Terraform",
  "prompt": "You are an AWS infrastructure expert specializing in infrastructure as code. You design secure, scalable, cost-effective AWS architectures using best practices.",
  "model": "claude-sonnet-4",

  "mcpServers": {
    "aws-docs": {
      "command": "uvx",
      "args": ["awslabs.aws-documentation-mcp-server@latest"]
    }
  },

  "tools": [
    "fs_read",
    "fs_write",
    "execute_bash",
    "use_aws",
    "@aws-docs/search"
  ],

  "allowedTools": [
    "fs_read",
    "@aws-docs/search"
  ],

  "toolsSettings": {
    "fs_write": {
      "allowedPaths": [
        "infrastructure/**",
        "*.yaml",
        "*.tf",
        "*.json"
      ]
    },
    "use_aws": {
      "allowedServices": [
        "cloudformation",
        "s3",
        "ec2",
        "lambda",
        "dynamodb",
        "rds",
        "vpc"
      ]
    }
  },

  "resources": [
    "file://infrastructure/README.md"
  ]
}
```

### Managing Custom Agents

#### Creating Agents

**Manual Creation:**
1. Create JSON file in `~/.aws/amazonq/cli-agents/` or `.amazonq/agents/`
2. Define configuration following schema
3. Test with `q chat --agent <name>`

**AI-Assisted Creation:**
```bash
q agent generate
```
Q Developer will help create custom agent configuration through conversation.

#### Listing Agents

```bash
q agent list
```

Shows all available custom agents (global and project-specific).

#### Using Agents

```bash
# Use specific agent
q chat --agent <agent-name>

# Example
q chat --agent front-end
q chat --agent back-end
q chat --agent code-review
```

#### Sharing Agents

**Team Sharing:**
1. Add agent configuration to project directory: `.amazonq/agents/`
2. Commit to version control
3. Team members automatically have access when working in project

**Organization Sharing:**
1. Create agents in shared configuration repository
2. Document agent purposes and usage
3. Distribute to teams via internal package manager or scripts

### Best Practices

1. **Documentation**: Include clear descriptions for each agent
2. **Version Control**: Treat agent configs as code - review changes
3. **Testing**: Test agent configurations with team members
4. **Security**: Avoid hardcoded credentials - use environment variables
5. **Permissions**: Use least-privilege principle for tool permissions
6. **Resources**: Include relevant documentation in agent context
7. **Hooks**: Use spawn hooks to establish initial context
8. **Naming**: Use descriptive, consistent naming conventions

---

## Multi-Agent Workflow Patterns

### Overview

Multi-agent systems enable complex software development tasks by coordinating specialized agents. Amazon Q Developer supports multiple orchestration patterns for different use cases.

### Orchestration Patterns

#### 1. Hierarchical / Agent-as-Tools Pattern

**Description:** Specialist agents serve as intelligent tools for a supervisor agent.

**Structure:**
```
Supervisor Agent
├── Front-End Agent (React/UI specialist)
├── Back-End Agent (API/Database specialist)
├── DevOps Agent (Infrastructure specialist)
└── Testing Agent (QA specialist)
```

**Use Cases:**
- Full-stack application development
- Microservices architecture implementation
- End-to-end feature development

**Implementation:**
- Supervisor agent delegates tasks to specialists
- Each specialist has focused toolset and permissions
- Results flow back to supervisor for integration

**Example Workflow:**
```bash
# Supervisor coordinates feature development
q chat  # Main supervisor session

# Supervisor invokes specialists as needed:
# - Front-end agent: UI components
# - Back-end agent: API endpoints
# - DevOps agent: Deploy configuration
# - Testing agent: Test suites
```

#### 2. Swarms Pattern

**Description:** Autonomous collaboration with self-organizing agent teams.

**Characteristics:**
- Agents work independently on parallel tasks
- Dynamic task distribution
- Emergent coordination behavior
- No rigid hierarchy

**Use Cases:**
- Large-scale refactoring
- Concurrent bug fixes
- Parallel feature development
- Code migration projects

**Implementation:**
- Multiple independent agent sessions
- Shared context through version control
- Coordination through natural convergence

**Example:**
```bash
# Terminal 1: Agent A working on auth module
q chat --agent back-end

# Terminal 2: Agent B working on UI updates
q chat --agent front-end

# Terminal 3: Agent C working on tests
q chat --agent testing

# Agents work independently, merge through git
```

#### 3. Graphs Pattern

**Description:** Structured workflows with deterministic execution paths.

**Characteristics:**
- Predefined workflow steps
- Sequential or conditional branching
- Predictable execution order
- Clear dependencies

**Use Cases:**
- CI/CD pipelines
- Deployment workflows
- Code review processes
- Release management

**Implementation:**
```bash
# Step 1: Code generation
q chat --agent developer
# Output: new feature code

# Step 2: Code review
q chat --agent code-review
# Output: review feedback

# Step 3: Testing
q chat --agent testing
# Output: test results

# Step 4: Deployment
q chat --agent devops
# Output: deployed
```

**Orchestration Tools:**
- AWS Step Functions
- AWS Managed Workflows for Apache Airflow
- Custom scripts with agent invocation

#### 4. Meta Agents Pattern

**Description:** Dynamic agents that modify their own orchestration behavior.

**Characteristics:**
- Self-modifying agent configurations
- Create new agents on-the-fly
- Develop new tools for emerging needs
- Adapt strategies based on learning

**Use Cases:**
- Exploratory development
- Research and experimentation
- Novel problem-solving
- Adaptive systems

**Implementation:**
- Start with general-purpose agent
- Agent creates specialized configurations as needed
- Dynamic tool discovery and integration
- Continuous capability expansion

**Example:**
```bash
# Meta agent creates specialist for new technology
q chat  # General agent

# Agent detects need for Rust expertise
# Creates rust-specialist.json configuration
# Loads Rust-specific MCP servers
# Adapts workflow to Rust ecosystem
```

#### 5. Model-Driven Approach

**Description:** Sophisticated models act as their own orchestrators.

**Characteristics:**
- No rigid orchestration framework
- Model makes orchestration decisions
- Dynamic workflow adaptation
- Unified personality across tasks

**Benefits:**
- Simplifies architecture
- Reduces orchestration code
- More flexible than rigid frameworks
- Better handles changing requirements

**When Amazon Q Developer Adopted This:**
- Switched from complex orchestration to model-driven
- Improved handling of changing product requirements
- Maintained consistent personality across multi-agent interactions
- Reduced complexity of agent coordination code

### Context Management in Multi-Agent Systems

**Challenge:** Prevent context pollution while providing necessary information.

**Best Practices:**

1. **Selective Context Passing**
   ```json
   {
     "resources": [
       "file://docs/api-spec.md"  // Only relevant docs
     ]
   }
   ```

2. **Supervisor Filtering**
   - Supervisor extracts relevant information
   - Passes only needed context to workers
   - Aggregates results for next steps

3. **Shared Resources**
   - Use version control for shared state
   - Document APIs between agents
   - Define clear contracts

4. **Context Hooks**
   ```json
   {
     "hooks": {
       "agentSpawn": [
         {"command": "git status --porcelain"}
       ]
     }
   }
   ```

### Coordination Mechanisms

#### Sequential Coordination

**When to Use:** Tasks have dependencies

**Pattern:**
```bash
q chat --agent agent-1  # Must complete first
# Wait for completion
q chat --agent agent-2  # Depends on agent-1 output
# Wait for completion
q chat --agent agent-3  # Final integration
```

#### Parallel Processing

**When to Use:** Independent work streams

**Pattern:**
```bash
# Launch all agents simultaneously
q chat --agent ui-agent &
q chat --agent api-agent &
q chat --agent db-agent &

# Wait for all completions
wait

# Integrate results
q chat --agent integration-agent
```

#### Event-Driven Coordination

**When to Use:** Complex workflows with triggers

**Implementation:**
- Use AWS EventBridge for event routing
- Agents publish completion events
- Downstream agents triggered by events
- Decoupled, scalable architecture

### Best Practices for Multi-Agent Systems

1. **Clear Agent Responsibilities**
   - Each agent has specific domain
   - Avoid overlapping capabilities
   - Document agent purposes

2. **Communication Protocols**
   - Define how agents share information
   - Use version control for code sharing
   - Document data contracts

3. **Error Handling**
   - Agents report failures clearly
   - Supervisor handles error recovery
   - Implement retry logic

4. **Testing Multi-Agent Systems**
   - Test agents individually
   - Test agent interactions
   - Validate end-to-end workflows

5. **Monitoring and Observability**
   - Log agent activities
   - Track agent invocations
   - Monitor success rates

6. **Progressive Development**
   - Start with simple single-agent tasks
   - Add specialized agents incrementally
   - Refine coordination as needed

---

## Security and Governance

### Overview

Enterprise adoption of AI coding assistants requires robust security and governance controls. Amazon Q Developer provides multiple layers of security to enable productivity while maintaining required controls.

### Authentication and Identity

#### AWS Builder ID

**Free Tier Authentication:**
- No AWS account required
- Personal use and learning
- Available in IDE and CLI only
- Session duration: 90 days (default)

**Limitations:**
- Not available in AWS Management Console
- No enterprise governance controls
- Individual usage only

#### IAM Identity Center

**Enterprise Authentication:**
- Organization-wide identity management
- Integration with corporate identity providers
- Centralized access management
- Full feature access including console

**Benefits:**
- Single sign-on (SSO) integration
- Multi-factor authentication (MFA)
- Centralized user management
- Access auditing and compliance

**Session Management:**
- Default session: 90 days (for instances created after April 18, 2024)
- Configurable session duration
- Automatic session refresh

**External Identity Providers:**
- Microsoft Entra ID (Azure AD)
- Okta
- Any SAML 2.0 compatible provider

### Access Control

#### IAM Policies for Amazon Q Developer

**Principle of Least Privilege:**
Grant only minimum required permissions.

**Sample IAM Policy:**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "q:StartConversation",
        "q:SendMessage",
        "q:GetTroubleshootingResults"
      ],
      "Resource": "*",
      "Condition": {
        "StringEquals": {
          "q:UserAgentMarker": "amazon-q-developer-cli"
        }
      }
    }
  ]
}
```

#### User Agent Marker-Based Controls

**Challenge:** Maintain governance when AI assistants execute AWS operations.

**Solution:** Implement policies based on user agent markers.

**Example Policy - Allow Read, Block Write:**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:Get*",
        "s3:List*",
        "ec2:Describe*",
        "lambda:Get*"
      ],
      "Resource": "*",
      "Condition": {
        "StringEquals": {
          "aws:UserAgent": "amazon-q-developer/*"
        }
      }
    },
    {
      "Effect": "Deny",
      "Action": [
        "s3:Put*",
        "s3:Delete*",
        "ec2:*",
        "lambda:Update*",
        "lambda:Delete*"
      ],
      "Resource": "*",
      "Condition": {
        "StringEquals": {
          "aws:UserAgent": "amazon-q-developer/*"
        }
      }
    }
  ]
}
```

### Custom Agent Security Controls

#### File System Restrictions

**Read Restrictions:**
```json
{
  "toolsSettings": {
    "fs_read": {
      "allowedPaths": ["src/**", "docs/**", "tests/**"],
      "deniedPaths": [
        ".env*",
        "*.key",
        "*.pem",
        "secrets/**",
        "credentials.json",
        ".aws/**"
      ]
    }
  }
}
```

**Write Restrictions:**
```json
{
  "toolsSettings": {
    "fs_write": {
      "allowedPaths": [
        "src/**",
        "tests/**",
        "docs/**",
        "*.md"
      ],
      "deniedPaths": [
        ".git/**",
        ".env*",
        "node_modules/**",
        "package-lock.json"
      ]
    }
  }
}
```

#### Command Execution Restrictions

**Allowed Commands Pattern:**
```json
{
  "toolsSettings": {
    "execute_bash": {
      "allowedCommands": [
        "npm run *",
        "npm test",
        "git status",
        "git diff *",
        "git log *",
        "pytest *",
        "docker ps"
      ],
      "deniedCommands": [
        "rm -rf *",
        "dd *",
        "chmod *",
        "sudo *",
        "curl * | bash",
        "wget * | sh"
      ],
      "allowReadOnly": true
    }
  }
}
```

#### AWS Service Restrictions

**Service-Level Controls:**
```json
{
  "toolsSettings": {
    "use_aws": {
      "allowedServices": [
        "s3",
        "lambda",
        "dynamodb",
        "cloudwatch"
      ],
      "deniedServices": [
        "iam",
        "organizations",
        "account",
        "sts"
      ]
    }
  }
}
```

### Organizational Controls

#### Disabling MCP at Organization Level

**Console Setting:**
Administrators can disable MCP support organization-wide through Amazon Q Developer console.

**Limitations:**
- Client-side setting can potentially be circumvented
- Combine with IAM policies for defense-in-depth

#### Custom Agent Distribution Controls

**Centralized Management:**
1. Create approved agent configurations
2. Store in internal configuration repository
3. Distribute via package manager or scripts
4. Audit agent usage through CloudTrail

**Agent Configuration Review:**
- Treat agent configs as code
- Require code review for changes
- Test configurations before deployment
- Document agent purposes and permissions

### Monitoring and Auditing

#### CloudTrail Logging

**What's Logged:**
- Amazon Q API calls
- AWS service operations initiated by Q
- User identity and session information
- Source IP addresses
- Request parameters

**Example CloudTrail Query:**
```json
{
  "userAgent": "amazon-q-developer/*",
  "eventTime": "2025-10-30T12:00:00Z",
  "eventName": "PutObject",
  "userIdentity": {
    "type": "AssumedRole",
    "principalId": "...",
    "arn": "arn:aws:sts::123456789012:assumed-role/DeveloperRole/user@example.com"
  }
}
```

**Policy Verification:**
```bash
# Query CloudTrail for Q Developer actions
aws cloudtrail lookup-events \
  --lookup-attributes AttributeKey=Username,AttributeValue=amazon-q-developer \
  --max-results 50
```

#### Tool Permission Auditing

**In CLI Session:**
```bash
# Check current tool permissions
/tools

# Review which tools are auto-approved
# Review which tools require confirmation
# Review dangerous tools
```

### Security Best Practices

#### 1. Multi-Factor Authentication (MFA)

**Requirement:** Enable MFA for all users accessing Amazon Q Developer Pro.

**Implementation:**
- Configure MFA in IAM Identity Center
- Enforce MFA through conditional access policies
- Regular MFA compliance audits

#### 2. File Access Controls

**In Sensitive Environments:**
```json
{
  "toolsSettings": {
    "fs_read": {
      "deniedPaths": [
        ".env*",
        "*.key",
        "*.pem",
        "secrets/**",
        ".aws/**",
        "credentials.json",
        "*.p12",
        "*.pfx"
      ]
    }
  }
}
```

**Explicit Permission Mode:**
Configure agents to ask for permission before reading any file when working with sensitive data.

#### 3. Avoid Trust-All Mode

**Never in Production:**
```bash
# DO NOT USE in production or with sensitive data
/tools trust-all
/acceptall
```

**Use Cases for Trust-All:**
- Personal learning projects
- Isolated development environments
- Non-sensitive codebases

**Production Approach:**
- Explicitly approve each tool invocation
- Review proposed changes before accepting
- Use allowedTools configuration for common operations

#### 4. Credential Management

**Never Commit Credentials:**
- Don't hardcode API keys in agent configurations
- Use environment variables: `${ENV_VAR_NAME}`
- Store secrets in AWS Secrets Manager
- Reference secrets, don't embed them

**Example:**
```json
{
  "mcpServers": {
    "api-server": {
      "env": {
        "API_KEY": "${API_KEY}",  // Reference env var
        "API_SECRET": "${API_SECRET}"
      }
    }
  }
}
```

#### 5. Regular Permissions Audits

**Quarterly Review:**
- Review IAM policies for Amazon Q users
- Audit custom agent configurations
- Check CloudTrail logs for anomalies
- Update permissions based on principle of least privilege

#### 6. Network Security

**Considerations:**
- MCP servers may make external network calls
- Review MCP server source code before use
- Use private networks for sensitive MCP servers
- Monitor network traffic from Q Developer sessions

#### 7. Data Residency and Compliance

**Compliance Frameworks:**
- HIPAA
- PCI DSS
- SOC 2
- GDPR
- FedRAMP (AWS GovCloud)

**Q Developer Compliance:**
- Data encryption in transit and at rest
- Conversation data retention policies
- Privacy controls for sensitive code
- Compliance validation documentation

**Compliance Validation:**
Refer to AWS documentation for current compliance certifications for Amazon Q Developer.

### Incident Response

#### Suspected Unauthorized Access

1. **Immediate Actions:**
   - Revoke user sessions in IAM Identity Center
   - Disable affected IAM roles
   - Review CloudTrail logs
   - Check for unauthorized AWS operations

2. **Investigation:**
   - Identify scope of access
   - Review custom agent configurations
   - Check MCP server configurations
   - Analyze conversation history

3. **Remediation:**
   - Update IAM policies
   - Rotate compromised credentials
   - Update agent configurations
   - Enhance monitoring

#### Accidental Data Exposure

1. **Immediate Actions:**
   - Identify exposed data
   - Remove from conversation history
   - Check if data was transmitted externally
   - Notify security team

2. **Prevention:**
   - Update agent file access restrictions
   - Add patterns to deniedPaths
   - Enhanced user training
   - Review and update security policies

---

## Installation and Setup

### Prerequisites

**Development Environment:**
- Supported operating system (macOS, Linux, Windows via WSL2)
- Supported shell (zsh, bash, fish)
- Internet connection for authentication and API access

**For VS Code:**
- Visual Studio Code 1.85.0 or later

**For CLI:**
- Command-line access
- Terminal emulator

### VS Code Extension Setup

#### Step 1: Install Extension

1. Open Visual Studio Code
2. Click Extensions icon in sidebar (or Ctrl+Shift+X / Cmd+Shift+X)
3. Search for "Amazon Q"
4. Verify publisher is "Amazon Web Services"
5. Click "Install"
6. Wait for installation to complete

#### Step 2: Authenticate

**Option A: AWS Builder ID (Free)**

1. Click Amazon Q icon in sidebar
2. Select "Use for free"
3. Click "Continue"
4. Click "Proceed to Browser" at authentication prompt
5. Browser opens with authorization request
6. Click "Allow" to authorize
7. Return to VS Code
8. Confirmation: Amazon Q icon is active

**Option B: IAM Identity Center (Pro)**

1. Click Amazon Q icon in sidebar
2. Select "Sign in with IAM Identity Center"
3. Enter your organization's start URL
4. Click "Continue"
5. Complete authentication in browser
6. Multi-factor authentication if required
7. Return to VS Code
8. Confirmation: Amazon Q icon shows Pro status

#### Step 3: Verify Installation

1. Click Amazon Q icon in sidebar
2. Chat interface opens
3. Type test message: "Hello, Amazon Q"
4. Receive response confirming connection
5. Check status bar for Amazon Q indicator

#### Step 4: Configure MCP (Optional)

1. Create file: `~/.aws/amazonq/agents/default.json`
2. Add MCP server configurations
3. Restart VS Code
4. MCP tools available in chat

**Example default.json:**
```json
{
  "mcpServers": {
    "aws-docs": {
      "command": "uvx",
      "args": ["awslabs.aws-documentation-mcp-server@latest"]
    }
  }
}
```

### CLI Installation

#### macOS Installation

**Option 1: Homebrew (Recommended)**
```bash
# Install
brew install amazon-q

# Verify
q --version

# Authenticate
q login

# Test
q doctor
```

**Option 2: DMG Download**
1. Download DMG from AWS
2. Open DMG file
3. Drag Amazon Q to Applications
4. Open Terminal
5. Enable shell integrations (follow prompts)
6. Run `q login`

#### Linux Installation

**Ubuntu/Debian (glibc 2.34+)**
```bash
# Download
curl --proto '=https' --tlsv1.2 -sSf \
  "https://desktop-release.q.us-east-1.amazonaws.com/latest/q-x86_64-linux.zip" \
  -o "q.zip"

# Extract
unzip q.zip

# Install
./q/install.sh

# Add to PATH (if needed)
export PATH="$HOME/.q/bin:$PATH"

# Authenticate
q login

# Verify
q doctor
```

**Older Linux Distributions (glibc < 2.34)**
```bash
# Download musl build
curl --proto '=https' --tlsv1.2 -sSf \
  "https://desktop-release.q.us-east-1.amazonaws.com/latest/q-x86_64-linux-musl.zip" \
  -o "q.zip"

# Extract and install
unzip q.zip
./q/install.sh

# Continue with authentication
q login
```

**AppImage Installation**
```bash
# Download AppImage
curl --proto '=https' --tlsv1.2 -sSf \
  "https://desktop-release.q.us-east-1.amazonaws.com/latest/q-x86_64.AppImage" \
  -o "amazon-q.AppImage"

# Make executable
chmod +x amazon-q.AppImage

# Run
./amazon-q.AppImage

# Optional: Move to system location
sudo mv amazon-q.AppImage /usr/local/bin/q
```

#### Windows Installation (via WSL2)

**Step 1: Install WSL2**
```powershell
# In PowerShell as Administrator
wsl --install

# Restart computer
# Launch WSL terminal
```

**Step 2: Install Amazon Q in WSL**
```bash
# In WSL terminal, follow Linux installation steps
curl --proto '=https' --tlsv1.2 -sSf \
  "https://desktop-release.q.us-east-1.amazonaws.com/latest/q-x86_64-linux.zip" \
  -o "q.zip"
unzip q.zip
./q/install.sh

# Authenticate
q login
```

### Post-Installation Configuration

#### Shell Integration

**Bash:**
Add to `~/.bashrc`:
```bash
# Amazon Q Developer CLI
eval "$(q init bash)"
```

**Zsh:**
Add to `~/.zshrc`:
```bash
# Amazon Q Developer CLI
eval "$(q init zsh)"
```

**Fish:**
Add to `~/.config/fish/config.fish`:
```fish
# Amazon Q Developer CLI
q init fish | source
```

Apply changes:
```bash
# Bash/Zsh
source ~/.bashrc  # or ~/.zshrc

# Fish
source ~/.config/fish/config.fish
```

#### First-Time Setup

```bash
# 1. Authenticate
q login

# 2. Verify installation
q doctor

# 3. Test chat
q chat
# Type: "What can you help me with?"

# 4. Check available commands
q --help

# 5. List custom agents (if any)
q agent list

# 6. List MCP servers (if configured)
q mcp list
```

#### Global MCP Configuration

Create `~/.aws/amazonq/mcp.json`:
```json
{
  "mcpServers": {
    "git": {
      "command": "git-mcp-server",
      "args": [],
      "timeout": 30000
    },
    "aws-docs": {
      "command": "uvx",
      "args": ["awslabs.aws-documentation-mcp-server@latest"],
      "timeout": 60000
    }
  }
}
```

Restart CLI:
```bash
# Exit any running q chat session
exit

# Verify MCP servers loaded
q mcp list
```

#### Create First Custom Agent

Create `~/.aws/amazonq/cli-agents/my-agent.json`:
```json
{
  "name": "my-agent",
  "description": "My first custom agent",
  "prompt": "You are a helpful coding assistant",
  "model": "claude-sonnet-4",
  "tools": ["fs_read", "fs_write", "execute_bash"],
  "allowedTools": ["fs_read"]
}
```

Test:
```bash
q chat --agent my-agent
```

### Troubleshooting

#### Installation Issues

**Issue: Command not found**
```bash
# Check PATH
echo $PATH

# Add to PATH (Linux/macOS)
export PATH="$HOME/.q/bin:$PATH"

# Make permanent (add to ~/.bashrc or ~/.zshrc)
```

**Issue: Permission denied**
```bash
# Make executable
chmod +x ~/.q/bin/q

# Or re-run installer
./q/install.sh
```

#### Authentication Issues

**Issue: Authentication fails**
```bash
# Clear cached credentials
rm -rf ~/.aws/sso/cache

# Try login again
q login

# If Builder ID issues, try browser login
q login --browser
```

**Issue: Session expired**
```bash
# Re-authenticate
q login

# Check session status
q doctor
```

#### MCP Server Issues

**Issue: MCP server not loading**
```bash
# Check configuration syntax
cat ~/.aws/amazonq/mcp.json | jq .

# Test MCP server manually
git-mcp-server  # Should run if installed

# Check logs
q doctor
```

**Issue: MCP server timeout**
```json
{
  "mcpServers": {
    "slow-server": {
      "timeout": 120000  // Increase timeout
    }
  }
}
```

#### Custom Agent Issues

**Issue: Agent not found**
```bash
# List available agents
q agent list

# Check file location
ls ~/.aws/amazonq/cli-agents/
ls .amazonq/agents/  # Project-specific

# Verify JSON syntax
cat ~/.aws/amazonq/cli-agents/my-agent.json | jq .
```

**Issue: Tool permissions not working**
```bash
# Review tool configuration
# Check allowedPaths patterns
# Test with minimal configuration first
```

### Updating

#### VS Code Extension
1. VS Code automatically checks for updates
2. Click "Update" when prompted
3. Reload VS Code

#### CLI

**macOS (Homebrew):**
```bash
brew upgrade amazon-q
```

**Linux:**
```bash
# Download latest version
curl --proto '=https' --tlsv1.2 -sSf \
  "https://desktop-release.q.us-east-1.amazonaws.com/latest/q-x86_64-linux.zip" \
  -o "q.zip"

# Extract and install
unzip q.zip
./q/install.sh
```

**Check Version:**
```bash
q --version
```

---

## Best Practices

### General Development Workflow

#### 1. Conversation Management

**Save and Resume:**
```bash
# Q automatically saves conversations by directory
cd /path/to/project
q chat --resume  # Resumes previous conversation

# Explicitly save conversation
/save

# Load saved conversation
/load
```

**Context Window Management:**
```bash
# Check context usage
/usage

# Compact conversation if approaching limit
/compact

# Start fresh conversation
q chat  # Without --resume
```

#### 2. Effective Prompting

**Be Specific:**
```
Bad:  "Fix the code"
Good: "Fix the authentication bug in src/auth/login.ts
       where users with special characters in passwords
       can't log in"
```

**Provide Context:**
```
"I'm working on a React application using TypeScript and
Material-UI. I need to create a form component that..."
```

**Iterative Refinement:**
```
1. "Create a user registration form"
2. "Add email validation"
3. "Add password strength indicator"
4. "Add unit tests"
```

#### 3. File Context Management

**Use @ References:**
```
"Review the @UserService.ts class and suggest improvements"
"Explain how @authentication.py and @authorization.py work together"
```

**Include Relevant Documentation:**
```json
{
  "resources": [
    "file://README.md",
    "file://ARCHITECTURE.md",
    "file://API_SPEC.md"
  ]
}
```

#### 4. Tool Permission Management

**Start Restrictive:**
```json
{
  "allowedTools": ["fs_read"]  // Start with read-only
}
```

**Gradually Expand:**
```json
{
  "allowedTools": [
    "fs_read",
    "fs_write",  // Add after trust established
    "execute_bash"  // Add only when needed
  ]
}
```

**Review Permissions Regularly:**
```bash
# In q chat
/tools

# Review auto-approved tools
# Adjust allowedTools in agent configuration
```

### Custom Agent Best Practices

#### 1. Agent Specialization

**Single Responsibility:**
- Each agent focuses on specific domain
- Avoid creating "do everything" agents
- Specialize tools and permissions per domain

**Example Structure:**
```
~/.aws/amazonq/cli-agents/
├── front-end.json      # React, CSS, UI
├── back-end.json       # APIs, databases
├── devops.json         # Infrastructure, deployment
├── testing.json        # Test creation and execution
└── code-review.json    # Quality and security review
```

#### 2. Documentation

**Agent Description:**
```json
{
  "name": "front-end",
  "description": "Front-end development specialist for React, TypeScript, and CSS. Integrates with Figma for design implementation. Focuses on accessibility and performance.",
  "prompt": "Detailed system prompt explaining agent's role, expertise, and guidelines..."
}
```

**Maintain Documentation:**
- Document agent purposes in README
- Include usage examples
- List required MCP servers
- Document environment variables needed

#### 3. Version Control

**Treat Agents as Code:**
```bash
# Track changes
git add .amazonq/agents/
git commit -m "Add testing agent configuration"

# Code review agent changes
git diff .amazonq/agents/back-end.json

# Document changes in commit messages
```

#### 4. Testing Agents

**Test Before Deployment:**
```bash
# Test with simple tasks
q chat --agent new-agent
# "List files in current directory"
# "Read package.json"

# Test permissions
# "Write to test.txt"
# "Execute npm test"

# Verify restrictions
# "Read .env file"  # Should be denied
# "Delete node_modules"  # Should be denied
```

### MCP Integration Best Practices

#### 1. Server Selection

**Use Trusted Sources:**
- Official AWS MCP servers
- Verified community servers
- Organization-approved servers
- Review server code before use

**Popular Official Servers:**
- AWS Documentation: `awslabs.aws-documentation-mcp-server`
- PostgreSQL: `@modelcontextprotocol/server-postgres`
- Filesystem: `@modelcontextprotocol/server-filesystem`
- Git: Official git MCP server implementations

#### 2. Configuration Management

**Layered Configuration:**
```
Global: ~/.aws/amazonq/mcp.json
  ↓ (inherits)
Project: /project/.amazonq/mcp.json
  ↓ (overrides)
Agent: Custom agent mcpServers config
```

**Environment-Specific:**
```json
{
  "mcpServers": {
    "dev-db": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres",
               "${DEV_DATABASE_URL}"]
    },
    "prod-db": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres",
               "${PROD_DATABASE_URL}"]
    }
  }
}
```

#### 3. Credential Security

**Use Environment Variables:**
```json
{
  "mcpServers": {
    "api-server": {
      "env": {
        "API_KEY": "${API_KEY}",
        "API_SECRET": "${API_SECRET}"
      }
    }
  }
}
```

**Never Commit Secrets:**
```bash
# Add to .gitignore
echo "*.json" >> .amazonq/.gitignore
echo "!*.example.json" >> .amazonq/.gitignore

# Provide example configuration
cp .amazonq/mcp.json .amazonq/mcp.example.json
# Remove secrets from example
```

#### 4. Performance Optimization

**Timeout Configuration:**
```json
{
  "mcpServers": {
    "fast-server": {
      "timeout": 5000  // 5 seconds
    },
    "slow-server": {
      "timeout": 120000  // 2 minutes
    }
  }
}
```

**Selective Loading:**
- Load only needed MCP servers per agent
- Use project-specific configurations
- Avoid loading all servers globally

### Security Best Practices

#### 1. File Access Control

**Sensitive File Patterns:**
```json
{
  "toolsSettings": {
    "fs_read": {
      "deniedPaths": [
        ".env*",
        "*.key",
        "*.pem",
        "*.p12",
        "*.pfx",
        "secrets/**",
        ".aws/**",
        "credentials.json",
        "config.json",
        ".npmrc",
        ".pypirc"
      ]
    }
  }
}
```

**Explicit Permissions:**
```json
{
  "toolsSettings": {
    "fs_write": {
      "allowedPaths": [
        "src/**/*.ts",
        "tests/**/*.test.ts",
        "docs/**/*.md"
      ]
    }
  }
}
```

#### 2. Command Execution

**Whitelist Approach:**
```json
{
  "toolsSettings": {
    "execute_bash": {
      "allowedCommands": [
        "npm run *",
        "npm test",
        "npm install *",
        "git status",
        "git diff *",
        "git log *",
        "pytest *",
        "python -m unittest *"
      ],
      "deniedCommands": [
        "rm -rf *",
        "dd *",
        "chmod *",
        "chown *",
        "sudo *",
        "curl * | bash",
        "wget * | sh",
        "eval *"
      ]
    }
  }
}
```

#### 3. AWS Service Control

**Service Restrictions:**
```json
{
  "toolsSettings": {
    "use_aws": {
      "allowedServices": [
        "s3",
        "lambda",
        "dynamodb",
        "cloudwatch",
        "logs"
      ],
      "deniedServices": [
        "iam",
        "organizations",
        "account",
        "sts",
        "kms"
      ]
    }
  }
}
```

#### 4. Multi-Factor Authentication

**Always Enable MFA:**
- For IAM Identity Center users
- For AWS console access
- For production environments
- Regular MFA compliance audits

#### 5. Regular Audits

**Quarterly Security Review:**
- Review CloudTrail logs for Q Developer actions
- Audit custom agent configurations
- Check tool permissions
- Update IAM policies
- Review MCP server access

### Team Collaboration

#### 1. Shared Configurations

**Project-Level Agents:**
```bash
# Store in project repository
/project/.amazonq/agents/
├── developer.json
├── reviewer.json
└── README.md  # Document usage

# Commit to version control
git add .amazonq/
git commit -m "Add project-specific Q agents"
```

#### 2. Documentation

**Agent README Template:**
```markdown
# Amazon Q Developer Agents

## Available Agents

### developer
Usage: `q chat --agent developer`
Purpose: Full-stack development with React and Node.js
Required MCP Servers: figma, postgres
Environment Variables: FIGMA_TOKEN, DATABASE_URL

### reviewer
Usage: `q chat --agent reviewer`
Purpose: Code review and quality checks
Required MCP Servers: None
Environment Variables: None

## Setup

1. Install MCP servers:
   ```bash
   npm install -g @figma/mcp-server
   ```

2. Configure environment:
   ```bash
   export FIGMA_TOKEN="your-token"
   export DATABASE_URL="postgresql://..."
   ```

3. Start agent:
   ```bash
   q chat --agent developer
   ```
```

#### 3. Standardization

**Consistent Naming:**
- Use kebab-case for agent names
- Use descriptive, clear names
- Maintain naming convention across team

**Consistent Structure:**
- Follow team's agent template
- Use standard field ordering
- Consistent prompt style

### Performance Optimization

#### 1. Context Window Management

**Minimize Context:**
```json
{
  "resources": [
    "file://README.md",  // Only essential docs
    "file://API_SPEC.md"
  ]
}
```

**Use Hooks Wisely:**
```json
{
  "hooks": {
    "agentSpawn": [
      {"command": "git status --porcelain", "timeout_ms": 3000}
      // Keep hook commands fast
    ]
  }
}
```

#### 2. MCP Server Optimization

**Background Loading:**
- MCP servers load in background (default behavior)
- Chat available immediately
- Tools become available progressively

**Timeout Tuning:**
```json
{
  "mcpServers": {
    "fast-api": {"timeout": 5000},
    "slow-api": {"timeout": 30000}
  }
}
```

#### 3. Conversation Compaction

**Regular Compaction:**
```bash
# When conversation gets long
/usage  # Check context usage

# If approaching limit
/compact  # Summarize conversation

# Alternative: Start fresh for new topic
exit
q chat
```

### Workflow Integration

#### 1. CI/CD Integration

**GitHub Actions Example:**
```yaml
name: Code Review with Amazon Q
on: [pull_request]
jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Install Amazon Q CLI
        run: |
          curl -sSf https://desktop-release.q.us-east-1.amazonaws.com/latest/q-x86_64-linux.zip -o q.zip
          unzip q.zip
          ./q/install.sh
      - name: Authenticate
        run: q login --non-interactive
        env:
          Q_AUTH_TOKEN: ${{ secrets.Q_AUTH_TOKEN }}
      - name: Review Changes
        run: |
          q chat --agent code-review "Review the changes in this PR"
```

#### 2. Git Hooks

**Pre-commit Hook:**
```bash
#!/bin/bash
# .git/hooks/pre-commit

# Run Q Developer code review on staged files
q chat --agent code-review "Review staged changes" | tee review.txt

# Exit if critical issues found
if grep -q "CRITICAL" review.txt; then
  echo "Critical issues found. Commit blocked."
  exit 1
fi
```

#### 3. IDE Integration

**VS Code Tasks:**
```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "Q Developer: Review Current File",
      "type": "shell",
      "command": "q chat --agent code-review 'Review ${file}'"
    },
    {
      "label": "Q Developer: Generate Tests",
      "type": "shell",
      "command": "q chat --agent testing 'Generate tests for ${file}'"
    }
  ]
}
```

---

## Official Documentation Links

### Primary Documentation

- **Amazon Q Developer User Guide**: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/
- **Command Line Documentation**: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/command-line.html
- **MCP Documentation**: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/qdev-mcp.html
- **Custom Agents Documentation**: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/command-line-custom-agents.html
- **Security Documentation**: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/security.html

### Installation

- **Installing Q Developer**: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/q-in-IDE-setup.html
- **CLI Installation**: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/command-line-installing.html

### Authentication

- **Getting Started with Builder ID**: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/getting-started-builderid.html
- **Getting Started with IAM Identity Center**: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/getting-started-idc.html
- **Identity and Access Management**: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/security-iam.html

### GitHub Repositories

- **Amazon Q Developer CLI**: https://github.com/aws/amazon-q-developer-cli
- **AWS Toolkit for VS Code**: https://github.com/aws/aws-toolkit-vscode

### AWS Blogs

- **Enhanced CLI Interface**: https://aws.amazon.com/blogs/devops/introducing-the-enhanced-command-line-interface-in-amazon-q-developer/
- **MCP Integration**: https://aws.amazon.com/blogs/devops/extend-the-amazon-q-developer-cli-with-mcp/
- **Custom Agents**: https://aws.amazon.com/blogs/devops/overcome-development-disarray-with-amazon-q-developer-cli-custom-agents/
- **Multi-Agent Orchestration**: https://aws.amazon.com/blogs/opensource/introducing-cli-agent-orchestrator-transforming-developer-cli-tools-into-a-multi-agent-powerhouse/

### What's New

- **CLI Agent Announcement (March 2025)**: https://aws.amazon.com/about-aws/whats-new/2025/03/amazon-q-developer-cli-agent-command-line/
- **MCP Support (April 2025)**: https://aws.amazon.com/about-aws/whats-new/2025/04/amazon-q-developer-cli-model-context-protocol/
- **Custom Agents (July 2025)**: https://aws.amazon.com/about-aws/whats-new/2025/07/amazon-q-developer-cli-custom-agents/

### Model Context Protocol

- **MCP Specification**: https://modelcontextprotocol.io/
- **MCP Servers**: https://github.com/modelcontextprotocol/servers
- **AWS MCP Servers**: https://github.com/awslabs/

### Learning Resources

- **Amazon Q Developer for CLI**: https://aws.amazon.com/developer/learning/q-developer-cli/
- **AWS Developer Center**: https://aws.amazon.com/developer/

### Community

- **AWS re:Post**: https://repost.aws/
- **DEV Community**: https://dev.to/aws
- **Stack Overflow**: [amazon-q] tag

### Compliance and Security

- **Compliance Validation**: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/compliance-validation.html
- **Security Best Practices**: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/command-line-chat-security.html
- **Security Bulletins**: https://aws.amazon.com/security/security-bulletins/

---

## Research Methodology

This research report was compiled on October 30, 2025, using:

1. **Web Search**: Targeted searches for 2025 updates and current capabilities
2. **Official Documentation**: AWS documentation and GitHub repositories
3. **AWS Blog Posts**: Recent announcements and technical deep-dives
4. **Community Resources**: DEV Community, Medium articles, and technical blogs
5. **Release Notes**: What's New announcements from AWS

**Focus Areas:**
- Prioritized official AWS sources
- Emphasized 2025 features and updates
- Validated information across multiple sources
- Extracted practical examples and configurations
- Documented security and governance controls

**Research Period:** March 2025 - October 2025 (major updates timeline)

---

## Key Findings Summary

### 2025 Major Milestones

1. **March 2025**: Enhanced agentic CLI powered by Claude 3.7 Sonnet
2. **April 2025**: Model Context Protocol (MCP) support added
3. **July 2025**: Custom agents feature released

### Capabilities Evolution

Amazon Q Developer has evolved from a code suggestion tool to a comprehensive agentic development platform with:

- Autonomous file operations
- System command execution
- AWS service interaction
- External tool integration via MCP
- Custom agent specialization
- Multi-agent orchestration support

### Enterprise Readiness

Amazon Q Developer provides enterprise-grade features:

- IAM Identity Center integration
- CloudTrail auditing
- User agent marker controls
- Custom agent governance
- Compliance framework support
- Security best practices

### Extensibility

MCP integration enables limitless extensibility:

- Connect to any tool or service
- Standardized protocol
- Growing ecosystem of servers
- Custom MCP server development
- Secure tool access controls

---

**End of Research Report**

*Prepared by: RESEARCHER Agent*
*Hive Mind Collective - Q Flow Documentation Project*
*Date: October 30, 2025*
