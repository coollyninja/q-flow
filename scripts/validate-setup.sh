#!/bin/bash

# Q Flow Setup Validation Script
# This script validates that Amazon Q Developer and Q Flow are properly configured
# Version: 1.0.0
# Last Updated: 2025-10-30

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Counters
PASSED=0
FAILED=0
WARNINGS=0

# Functions
print_header() {
  echo -e "\n${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
  echo -e "${BLUE}  Q Flow Setup Validation${NC}"
  echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"
}

print_section() {
  echo -e "\n${BLUE}$1${NC}"
}

check_pass() {
  echo -e "   ${GREEN}✓${NC} $1"
  ((PASSED++))
}

check_fail() {
  echo -e "   ${RED}✗${NC} $1"
  ((FAILED++))
}

check_warn() {
  echo -e "   ${YELLOW}⚠${NC} $1"
  ((WARNINGS++))
}

print_summary() {
  echo -e "\n${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
  echo -e "${BLUE}  Validation Summary${NC}"
  echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
  echo -e "\n  ${GREEN}Passed:${NC}   $PASSED"
  echo -e "  ${RED}Failed:${NC}   $FAILED"
  echo -e "  ${YELLOW}Warnings:${NC} $WARNINGS\n"

  if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}✓ Setup validation completed successfully!${NC}\n"
    return 0
  else
    echo -e "${RED}✗ Setup validation failed. Please address the issues above.${NC}\n"
    return 1
  fi
}

# Main validation

print_header

# 1. Check Node.js
print_section "1. Checking Node.js Installation"
if command -v node &> /dev/null; then
  NODE_VERSION=$(node --version | sed 's/v//')
  MAJOR_VERSION=$(echo $NODE_VERSION | cut -d. -f1)

  if [ "$MAJOR_VERSION" -ge 18 ]; then
    check_pass "Node.js installed: v$NODE_VERSION"
  else
    check_fail "Node.js version too old: v$NODE_VERSION (requires v18.0.0+)"
  fi
else
  check_fail "Node.js not found - install from https://nodejs.org/"
fi

# 2. Check npm
print_section "2. Checking npm Installation"
if command -v npm &> /dev/null; then
  NPM_VERSION=$(npm --version)
  MAJOR_VERSION=$(echo $NPM_VERSION | cut -d. -f1)

  if [ "$MAJOR_VERSION" -ge 9 ]; then
    check_pass "npm installed: v$NPM_VERSION"
  else
    check_warn "npm version may be outdated: v$NPM_VERSION (recommends v9.0.0+)"
  fi
else
  check_fail "npm not found"
fi

# 3. Check Git
print_section "3. Checking Git Installation"
if command -v git &> /dev/null; then
  GIT_VERSION=$(git --version | awk '{print $3}')
  check_pass "Git installed: v$GIT_VERSION"
else
  check_fail "Git not found - install from https://git-scm.com/"
fi

# 4. Check VS Code
print_section "4. Checking VS Code Installation"
if command -v code &> /dev/null; then
  CODE_VERSION=$(code --version | head -n 1)
  check_pass "VS Code installed: v$CODE_VERSION"

  # Check for Amazon Q extension
  if code --list-extensions | grep -q "amazonwebservices.amazon-q-vscode"; then
    check_pass "Amazon Q extension installed"
  else
    check_fail "Amazon Q extension not found - install from VS Code marketplace"
  fi
else
  check_fail "VS Code CLI not found - ensure 'code' is in PATH"
fi

# 5. Check Python
print_section "5. Checking Python Installation"
if command -v python3 &> /dev/null; then
  PYTHON_VERSION=$(python3 --version | awk '{print $2}')
  check_pass "Python3 installed: v$PYTHON_VERSION"
else
  check_warn "Python3 not found - needed for some MCP servers"
fi

# 6. Check Q CLI
print_section "6. Checking Amazon Q CLI"
if command -v q &> /dev/null; then
  Q_VERSION=$(q --version 2>&1 | head -n 1 || echo "unknown")
  check_pass "Q CLI installed: $Q_VERSION"

  # Check authentication
  if q auth status &> /dev/null; then
    Q_USER=$(q whoami 2>&1 | head -n 1 || echo "unknown")
    check_pass "Authenticated as: $Q_USER"
  else
    check_fail "Not authenticated - run 'q login'"
  fi
else
  check_fail "Q CLI not found - install from https://q.aws.dev/"
fi

# 7. Check MCP Servers
print_section "7. Checking MCP Servers"
if command -v q &> /dev/null; then
  MCP_OUTPUT=$(q mcp list 2>&1 || echo "")

  if echo "$MCP_OUTPUT" | grep -q "git"; then
    check_pass "Git MCP server registered"
  else
    check_warn "Git MCP server not registered - see setup guide"
  fi

  if echo "$MCP_OUTPUT" | grep -q "filesystem"; then
    check_pass "Filesystem MCP server registered"
  else
    check_warn "Filesystem MCP server not registered - see setup guide"
  fi

  # Count active servers
  ACTIVE_COUNT=$(echo "$MCP_OUTPUT" | grep -c "active" 2>/dev/null || echo "0")
  if [ "$ACTIVE_COUNT" -gt 0 ]; then
    check_pass "Active MCP servers: $ACTIVE_COUNT"
  else
    check_warn "No active MCP servers found"
  fi
else
  check_fail "Cannot check MCP servers (Q CLI not available)"
fi

# 8. Check Custom Agents
print_section "8. Checking Custom Agents"
if command -v q &> /dev/null && q auth status &> /dev/null; then
  AGENT_OUTPUT=$(q agent list 2>&1 || echo "")

  if echo "$AGENT_OUTPUT" | grep -q "QFlow"; then
    AGENT_COUNT=$(echo "$AGENT_OUTPUT" | grep -c "QFlow" 2>/dev/null || echo "0")
    check_pass "Q Flow agents registered: $AGENT_COUNT"
  else
    check_warn "No Q Flow agents registered - see agent creation guide"
  fi
else
  check_warn "Cannot check agents (Q CLI not authenticated)"
fi

# 9. Check Project Structure
print_section "9. Checking Project Structure"
REQUIRED_DIRS=("src/agents" "src/flows" "src/tools" "docs" "tests")

for dir in "${REQUIRED_DIRS[@]}"; do
  if [ -d "$dir" ]; then
    check_pass "Directory exists: $dir"
  else
    check_warn "Directory missing: $dir (create with: mkdir -p $dir)"
  fi
done

# 10. Check Configuration Files
print_section "10. Checking Configuration Files"

if [ -f ".vscode/settings.json" ]; then
  check_pass "VS Code settings configured"
else
  check_warn ".vscode/settings.json not found - see workspace configuration guide"
fi

if [ -f ".vscode/tasks.json" ]; then
  check_pass "VS Code tasks configured"
else
  check_warn ".vscode/tasks.json not found - see workspace configuration guide"
fi

# 11. Check Network Connectivity
print_section "11. Checking Network Connectivity"

if curl -s --connect-timeout 5 https://q.aws.dev > /dev/null 2>&1; then
  check_pass "Can reach q.aws.dev"
else
  check_warn "Cannot reach q.aws.dev - check internet connection"
fi

if curl -s --connect-timeout 5 https://aws.amazon.com > /dev/null 2>&1; then
  check_pass "Can reach AWS services"
else
  check_warn "Cannot reach AWS services - check firewall/proxy settings"
fi

# 12. Check Disk Space
print_section "12. Checking System Resources"

if command -v df &> /dev/null; then
  DISK_AVAIL=$(df -h . | awk 'NR==2 {print $4}' | sed 's/G//' | cut -d. -f1)
  if [ "$DISK_AVAIL" -gt 2 ]; then
    check_pass "Sufficient disk space available"
  else
    check_warn "Low disk space: ${DISK_AVAIL}GB available (recommends 2GB+)"
  fi
fi

# Print summary
print_summary

exit $?
