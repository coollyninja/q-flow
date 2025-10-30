#!/bin/bash
# Q Flow - MCP Server Registration Script
# Registers common MCP servers for use with Amazon Q Developer and Q Flow

set -e

echo "🔧 Q Flow MCP Server Registration"
echo "=================================="
echo ""

# Color output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
WORKSPACE="${WORKSPACE_ROOT:-$(pwd)}"
MCP_CONFIG_DIR="${HOME}/.config/q/mcp"

echo -e "${BLUE}Workspace:${NC} ${WORKSPACE}"
echo -e "${BLUE}MCP Config:${NC} ${MCP_CONFIG_DIR}"
echo ""

# Create MCP config directory if it doesn't exist
mkdir -p "${MCP_CONFIG_DIR}"

# Function to register an MCP server
register_server() {
    local name=$1
    local command=$2
    local scope=$3
    local description=$4

    echo -e "${YELLOW}Registering:${NC} ${name}"

    if q mcp add \
        --name "${name}" \
        --command "${command}" \
        --scope "${scope}" 2>&1 | grep -q "already exists"; then
        echo -e "${GREEN}  ✓${NC} Already registered (skipping)"
    else
        echo -e "${GREEN}  ✓${NC} Registered successfully"
    fi

    echo "     ${description}"
    echo ""
}

# 1. Git MCP Server
# Provides Git operations (status, diff, log, commit, etc.)
echo "📦 Core MCP Servers"
echo "-------------------"

register_server \
    "git" \
    "npx -y @modelcontextprotocol/server-git" \
    "workspace" \
    "Git version control operations"

# 2. File System MCP Server
# Advanced file system operations
register_server \
    "filesystem" \
    "npx -y @modelcontextprotocol/server-filesystem ${WORKSPACE}" \
    "workspace" \
    "File system read/write operations"

# 3. GitHub MCP Server
# GitHub API integration
if [ -n "${GITHUB_TOKEN}" ]; then
    register_server \
        "github" \
        "npx -y @modelcontextprotocol/server-github" \
        "global" \
        "GitHub API integration (PRs, issues, comments)"
else
    echo -e "${YELLOW}⚠${NC}  Skipping GitHub server (GITHUB_TOKEN not set)"
    echo ""
fi

# 4. Search MCP Server
# Code and semantic search
register_server \
    "search" \
    "npx -y @modelcontextprotocol/server-search ${WORKSPACE}" \
    "workspace" \
    "Code search and semantic search"

echo ""
echo "🔬 Development & Testing MCP Servers"
echo "------------------------------------"

# 5. Testing MCP Server
# Test execution and coverage
register_server \
    "testing" \
    "node ${WORKSPACE}/.qflow/mcp-servers/testing-server.js" \
    "workspace" \
    "Test execution, coverage, and analysis"

# 6. Linting MCP Server
# Code quality and linting
register_server \
    "lint" \
    "node ${WORKSPACE}/.qflow/mcp-servers/lint-server.js" \
    "workspace" \
    "Linting and code quality checks"

# 7. Formatting MCP Server
# Code formatting
register_server \
    "format" \
    "node ${WORKSPACE}/.qflow/mcp-servers/format-server.js" \
    "workspace" \
    "Code formatting (Prettier, Black, etc.)"

echo ""
echo "📚 Documentation MCP Servers"
echo "----------------------------"

# 8. Documentation MCP Server
# Documentation generation
register_server \
    "documentation" \
    "node ${WORKSPACE}/.qflow/mcp-servers/doc-server.js" \
    "workspace" \
    "Documentation generation and maintenance"

echo ""
echo "🔐 Security & Analysis MCP Servers"
echo "----------------------------------"

# 9. Security Scan MCP Server
# Security vulnerability scanning
register_server \
    "security" \
    "node ${WORKSPACE}/.qflow/mcp-servers/security-server.js" \
    "workspace" \
    "Security scanning and vulnerability detection"

# 10. Code Review MCP Server
# Automated code review
register_server \
    "review" \
    "node ${WORKSPACE}/.qflow/mcp-servers/review-server.js" \
    "workspace" \
    "Automated code review and analysis"

echo ""
echo "☁️  AWS & Cloud MCP Servers (Optional)"
echo "--------------------------------------"

# 11. AWS MCP Server (if credentials available)
if [ -n "${AWS_PROFILE}" ] || [ -n "${AWS_ACCESS_KEY_ID}" ]; then
    register_server \
        "aws" \
        "npx -y @modelcontextprotocol/server-aws" \
        "global" \
        "AWS SDK integration"
else
    echo -e "${YELLOW}⚠${NC}  Skipping AWS server (AWS credentials not configured)"
    echo ""
fi

echo ""
echo "🎯 Custom & Utility MCP Servers"
echo "--------------------------------"

# 12. Memory MCP Server
# Project memory and context
register_server \
    "memory" \
    "node ${WORKSPACE}/.qflow/mcp-servers/memory-server.js" \
    "workspace" \
    "Project memory and context storage"

# 13. HTTP/Fetch MCP Server
# HTTP requests and API calls
register_server \
    "http" \
    "npx -y @modelcontextprotocol/server-fetch" \
    "global" \
    "HTTP requests and web fetching"

echo ""
echo "✅ Verification"
echo "---------------"

# List all registered servers
echo "Registered MCP servers:"
q mcp list | grep -E "Name|Status|Command" || true

echo ""
echo "Check server status:"
q mcp status

echo ""
echo -e "${GREEN}✓${NC} MCP server registration complete!"
echo ""
echo "Next steps:"
echo "  1. Verify servers: q mcp status"
echo "  2. Test a server: q chat --agent planner.json --trust-tools=@git/git_status"
echo "  3. Configure tool trust in your agent configs"
echo ""
echo "Documentation: docs/examples/mcp/README.md"
