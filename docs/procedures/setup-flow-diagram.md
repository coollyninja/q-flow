# Amazon Q Developer Setup Flow Diagram

This document contains visual diagrams for the Amazon Q Developer setup process.

## Complete Setup Flow

```mermaid
flowchart TD
    Start([Start Setup]) --> CheckPrereqs{Prerequisites<br/>Met?}

    CheckPrereqs -->|No| InstallPrereqs[Install Prerequisites:<br/>- Node.js 18+<br/>- npm 9+<br/>- Git 2.30+<br/>- VS Code 1.85+<br/>- Python 3.8+]
    InstallPrereqs --> CheckPrereqs

    CheckPrereqs -->|Yes| InstallQ[Install Amazon Q Developer:<br/>- VS Code Extension<br/>- Q CLI]

    InstallQ --> ChooseAuth{Choose<br/>Authentication}

    ChooseAuth -->|Personal/Free| BuilderID[Setup AWS Builder ID:<br/>1. Create account<br/>2. Verify email<br/>3. Authenticate VS Code<br/>4. Authenticate CLI]

    ChooseAuth -->|Team/Enterprise| IAM[Setup IAM Identity Center:<br/>1. Configure SSO<br/>2. Set SSO URL<br/>3. Authenticate VS Code<br/>4. Authenticate CLI]

    BuilderID --> ConfigWorkspace[Configure VS Code Workspace:<br/>- Create project structure<br/>- Setup .vscode/settings.json<br/>- Setup .vscode/tasks.json<br/>- Create workspace file]

    IAM --> ConfigWorkspace

    ConfigWorkspace --> InstallMCP[Install MCP Servers:<br/>- Git server<br/>- Filesystem server<br/>- HTTP/Fetch server<br/>- Custom Q Flow server]

    InstallMCP --> RegisterMCP[Register MCP Servers:<br/>q mcp add for each server]

    RegisterMCP --> CreateAgents[Create Custom Agents:<br/>- Planner agent<br/>- Coder agent<br/>- Tester agent<br/>- Reviewer agent]

    CreateAgents --> RegisterAgents[Register Agents:<br/>q agent register for each]

    RegisterAgents --> CreateFlow[Create First Flow:<br/>hello-world.q-flow.yaml]

    CreateFlow --> TestFlow[Test Flow Execution:<br/>node executor.js hello-world.yaml]

    TestFlow --> ValidateSetup[Run Validation Script:<br/>./scripts/validate-setup.sh]

    ValidateSetup --> ValidationPass{All Checks<br/>Pass?}

    ValidationPass -->|No| TroubleshootFix[Troubleshoot Issues:<br/>- Check error messages<br/>- Review logs<br/>- Consult troubleshooting guide]

    TroubleshootFix --> ValidateSetup

    ValidationPass -->|Yes| Complete([Setup Complete!<br/>Ready for Q Flow Development])

    style Start fill:#e1f5ff
    style Complete fill:#d4edda
    style CheckPrereqs fill:#fff3cd
    style ChooseAuth fill:#fff3cd
    style ValidationPass fill:#fff3cd
    style BuilderID fill:#cfe2ff
    style IAM fill:#cfe2ff
    style CreateAgents fill:#e7d4f7
    style CreateFlow fill:#e7d4f7
    style TroubleshootFix fill:#f8d7da
```

## Authentication Flow

```mermaid
flowchart LR
    subgraph "AWS Builder ID (Free)"
        B1[Create Builder ID Account] --> B2[Verify Email]
        B2 --> B3[Authenticate VS Code]
        B3 --> B4[Authenticate CLI: q login]
        B4 --> B5[Verify: q whoami]
    end

    subgraph "IAM Identity Center (Pro)"
        I1[Configure SSO Settings] --> I2[Set SSO Start URL]
        I2 --> I3[Configure CLI: q configure sso]
        I3 --> I4[Browser Authentication]
        I4 --> I5[Authenticate VS Code]
        I5 --> I6[Verify: q auth status]
    end

    Start([Choose Auth Method]) --> B1
    Start --> I1
    B5 --> Authenticated([Authenticated])
    I6 --> Authenticated

    style Start fill:#e1f5ff
    style Authenticated fill:#d4edda
```

## MCP Server Architecture

```mermaid
graph TB
    subgraph "Amazon Q Developer"
        QCli[Q CLI]
        QAgents[Custom Agents]
    end

    subgraph "MCP Runtime"
        MCPRegistry[MCP Registry]
        MCPBridge[MCP Bridge]
    end

    subgraph "MCP Servers"
        GitMCP[Git MCP Server<br/>- git_status<br/>- git_diff<br/>- git_log]
        FSMCP[Filesystem MCP Server<br/>- fs_read<br/>- fs_write<br/>- fs_list]
        HttpMCP[HTTP MCP Server<br/>- fetch<br/>- post<br/>- api_call]
        CustomMCP[Q Flow MCP Server<br/>- validate_flow<br/>- run_flow<br/>- get_agent_status]
    end

    subgraph "External Systems"
        Git[Git Repository]
        Files[File System]
        APIs[External APIs]
        QFlow[Q Flow Runtime]
    end

    QCli --> MCPRegistry
    QAgents --> MCPBridge
    MCPBridge --> MCPRegistry

    MCPRegistry --> GitMCP
    MCPRegistry --> FSMCP
    MCPRegistry --> HttpMCP
    MCPRegistry --> CustomMCP

    GitMCP --> Git
    FSMCP --> Files
    HttpMCP --> APIs
    CustomMCP --> QFlow

    style QCli fill:#ff9900
    style QAgents fill:#ff9900
    style GitMCP fill:#146eb4
    style FSMCP fill:#146eb4
    style HttpMCP fill:#146eb4
    style CustomMCP fill:#146eb4
```

## Custom Agent Architecture

```mermaid
graph LR
    subgraph "Agent Configurations"
        Planner[Planner Agent<br/>Tools: fs_read, git/*<br/>Permissions: Read-only]
        Coder[Coder Agent<br/>Tools: fs_read, fs_write, bash<br/>Permissions: Write to src/]
        Tester[Tester Agent<br/>Tools: fs_read, fs_write, bash<br/>Permissions: Write to tests/]
        Reviewer[Reviewer Agent<br/>Tools: fs_read, git/*<br/>Permissions: Read-only + analysis]
    end

    subgraph "Q CLI"
        QChat[q chat --agent]
    end

    subgraph "MCP Tools"
        Tools[Registered MCP Servers<br/>and Tools]
    end

    subgraph "Outputs"
        Plan[Plan Document]
        Code[Code Changes]
        Tests[Test Files]
        Review[Review Report]
    end

    Planner --> QChat
    Coder --> QChat
    Tester --> QChat
    Reviewer --> QChat

    QChat --> Tools

    Tools --> Plan
    Tools --> Code
    Tools --> Tests
    Tools --> Review

    style Planner fill:#e7d4f7
    style Coder fill:#e7d4f7
    style Tester fill:#e7d4f7
    style Reviewer fill:#e7d4f7
    style QChat fill:#ff9900
```

## Q Flow Execution Model

```mermaid
sequenceDiagram
    participant User
    participant FlowExecutor
    participant QCli as Q CLI
    participant Agent as Custom Agent
    participant MCP as MCP Server
    participant System as File System/Git

    User->>FlowExecutor: Run flow (hello-world.yaml)
    FlowExecutor->>FlowExecutor: Load flow definition
    FlowExecutor->>FlowExecutor: Parse nodes and edges

    loop For Each Node
        FlowExecutor->>QCli: Execute node with agent config
        QCli->>Agent: Load agent preset
        Agent->>Agent: Apply tool permissions

        QCli->>Agent: Send prompt with context
        Agent->>MCP: Request tool execution
        MCP->>System: Perform operations
        System-->>MCP: Return results
        MCP-->>Agent: Tool response

        Agent->>Agent: Generate response
        Agent-->>QCli: Complete task
        QCli-->>FlowExecutor: Node output

        FlowExecutor->>FlowExecutor: Save artifacts
    end

    FlowExecutor-->>User: Flow completed
    FlowExecutor->>System: Save execution report
```

## Validation Checklist Flow

```mermaid
flowchart TD
    Start([Run Validation]) --> Check1[Check Node.js >= 18]
    Check1 --> Check2[Check npm >= 9]
    Check2 --> Check3[Check Git >= 2.30]
    Check3 --> Check4[Check VS Code >= 1.85]
    Check4 --> Check5[Check Python >= 3.8]
    Check5 --> Check6[Check Q CLI installed]
    Check6 --> Check7[Check Authentication]
    Check7 --> Check8[Check MCP Servers]
    Check8 --> Check9[Check Custom Agents]
    Check9 --> Check10[Check Project Structure]
    Check10 --> Check11[Check VS Code Config]
    Check11 --> Check12[Check Network Connectivity]
    Check12 --> Summary[Generate Summary Report]
    Summary --> Result{All Passed?}

    Result -->|Yes| Success([✓ Ready for Development])
    Result -->|No| Failure([✗ Review Failed Checks])

    style Start fill:#e1f5ff
    style Success fill:#d4edda
    style Failure fill:#f8d7da
    style Result fill:#fff3cd
```

## Troubleshooting Decision Tree

```mermaid
graph TD
    Issue([Experiencing Issues?]) --> Type{Issue Type}

    Type -->|Q CLI Not Found| T1[Check PATH variable<br/>Reinstall Q CLI]
    Type -->|Auth Failed| T2[Re-run q login<br/>Verify credentials<br/>Check SSO config]
    Type -->|MCP Registration| T3[Check server installation<br/>Use full path<br/>Test server manually]
    Type -->|Agent Validation| T4[Validate JSON syntax<br/>Check tool names<br/>Verify file paths]
    Type -->|VS Code Extension| T5[Reload window<br/>Check extension status<br/>Re-authenticate]
    Type -->|Flow Execution Hangs| T6[Check for blocking prompts<br/>Set timeout<br/>Trust tools explicitly]
    Type -->|Tool Call Fails| T7[Trust the tool<br/>Verify arguments<br/>Check path restrictions]

    T1 --> Retry{Fixed?}
    T2 --> Retry
    T3 --> Retry
    T4 --> Retry
    T5 --> Retry
    T6 --> Retry
    T7 --> Retry

    Retry -->|Yes| Success([Issue Resolved])
    Retry -->|No| Escalate([Consult Troubleshooting Guide<br/>or Contact Support])

    style Issue fill:#fff3cd
    style Success fill:#d4edda
    style Escalate fill:#f8d7da
```

---

## How to Use These Diagrams

1. **Setup Flow**: Follow the main flowchart step-by-step
2. **Authentication**: Choose your path based on account type
3. **MCP Architecture**: Understand how tools are integrated
4. **Agent Architecture**: See how different agents work together
5. **Execution Model**: Understand the runtime behavior
6. **Validation**: Check your setup systematically
7. **Troubleshooting**: Navigate to solutions based on issue type

These diagrams are also available in the main setup guide at [AMAZON_Q_SETUP.md](./AMAZON_Q_SETUP.md).
