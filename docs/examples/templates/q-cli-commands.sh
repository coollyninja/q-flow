#!/bin/bash
# Q Flow - Amazon Q CLI Command Examples
# Common Q CLI commands for use with Q Flow orchestration

# ==============================================================================
# BASIC Q CLI COMMANDS
# ==============================================================================

# Start interactive chat with Amazon Q Developer
q chat

# Start chat with a specific prompt
q chat "Explain how to implement authentication in Node.js"

# Non-interactive mode (for automation)
q chat --no-interactive "Generate unit tests for auth.js"

# ==============================================================================
# CUSTOM AGENT USAGE
# ==============================================================================

# Use a custom agent configuration
q chat --agent .qflow/agents/planner.json "Plan a new feature for user profiles"

# Use custom agent with specific prompt
q chat \
  --agent .qflow/agents/coder.json \
  --no-interactive \
  "Implement the login function with JWT tokens"

# ==============================================================================
# TOOL TRUST CONFIGURATION
# ==============================================================================

# Trust specific tools
q chat \
  --agent .qflow/agents/coder.json \
  --trust-tools=fs_read,fs_write,@git/git_status \
  "Refactor the authentication module"

# Trust all tools (use with caution!)
q chat \
  --agent .qflow/agents/coder.json \
  --trust-all-tools \
  "Complete code review and apply fixes"

# ==============================================================================
# MCP SERVER MANAGEMENT
# ==============================================================================

# Add an MCP server
q mcp add \
  --name git \
  --command "npx -y @modelcontextprotocol/server-git" \
  --scope workspace

# Add MCP server with custom configuration
q mcp add \
  --name github \
  --command "npx -y @modelcontextprotocol/server-github" \
  --scope global \
  --env GITHUB_TOKEN="${GITHUB_TOKEN}"

# List registered MCP servers
q mcp list

# Check MCP server status
q mcp status

# Remove an MCP server
q mcp remove --name git

# ==============================================================================
# Q FLOW INTEGRATION EXAMPLES
# ==============================================================================

# 1. Planning Phase
q chat \
  --agent .qflow/agents/planner.json \
  --trust-tools=fs_read,@git/git_status,@git/git_log \
  --no-interactive \
  "$(cat <<'EOF'
Analyze the codebase and create a detailed plan for implementing:
- User profile page
- Profile editing functionality
- Avatar upload feature

Include:
1. Required files and changes
2. Dependencies between tasks
3. Testing requirements
4. Potential risks
EOF
)"

# 2. Code Implementation
q chat \
  --agent .qflow/agents/coder.json \
  --trust-tools=fs_read,fs_write,@git/git_diff \
  --no-interactive \
  "$(cat <<'EOF'
Implement the user profile page based on this plan:
${PLAN_OUTPUT}

Follow these guidelines:
- Use React hooks
- Implement proper error handling
- Add loading states
- Follow existing code style
EOF
)"

# 3. Testing
q chat \
  --agent .qflow/agents/tester.json \
  --trust-tools=fs_read,fs_write,execute_bash,@test/run_tests \
  --no-interactive \
  "Generate comprehensive unit tests for the new profile components and run them"

# 4. Code Review
q chat \
  --agent .qflow/agents/reviewer.json \
  --trust-tools=fs_read,@git/git_diff,@review/static_analysis,@review/security_scan \
  --no-interactive \
  "Review the changes in the current branch focusing on security and performance"

# 5. Documentation
q chat \
  --agent .qflow/agents/documenter.json \
  --trust-tools=fs_read,fs_write,@doc/generate_api_docs \
  --no-interactive \
  "Generate documentation for the new profile feature including API docs and user guide"

# ==============================================================================
# AMAZON Q DEVELOPER WORKFLOWS
# ==============================================================================

# Generate documentation (/doc workflow)
q chat --no-interactive "/doc Generate comprehensive documentation for src/auth/"

# Code review (/review workflow)
q chat --no-interactive "/review Analyze security issues in src/api/"

# Generate tests (/test workflow)
q chat --no-interactive "/test Create unit tests for src/services/user.js"

# Feature development
q chat --no-interactive "Develop a complete user authentication system with JWT"

# Code transformation
q chat --no-interactive "Upgrade this codebase from JavaScript to TypeScript"

# ==============================================================================
# BATCH PROCESSING
# ==============================================================================

# Process multiple files
for file in src/**/*.js; do
  echo "Processing $file..."
  q chat \
    --agent .qflow/agents/coder.json \
    --trust-tools=fs_read,fs_write \
    --no-interactive \
    "Add JSDoc comments to $file"
done

# Run multiple agents in sequence
PLAN=$(q chat --agent .qflow/agents/planner.json --no-interactive --trust-tools=fs_read "Plan refactoring of auth module")
CODE=$(q chat --agent .qflow/agents/coder.json --no-interactive --trust-tools=fs_read,fs_write "Implement: $PLAN")
TESTS=$(q chat --agent .qflow/agents/tester.json --no-interactive --trust-tools=fs_read,fs_write,execute_bash "Test changes: $CODE")

echo "Refactoring complete!"

# ==============================================================================
# CI/CD INTEGRATION
# ==============================================================================

# CI mode with pre-trusted tools
q chat \
  --agent .qflow/agents/reviewer.json \
  --trust-tools=fs_read,@git/git_diff,@review/security_scan \
  --no-interactive \
  --output-format=json \
  "Review PR #${PR_NUMBER} and output findings as JSON" \
  > review-results.json

# Automated testing in CI
q chat \
  --agent .qflow/agents/tester.json \
  --trust-all-tools \
  --no-interactive \
  "Run all tests and generate coverage report" \
  || exit 1

# ==============================================================================
# DEBUGGING AND TROUBLESHOOTING
# ==============================================================================

# Verbose output
q chat --verbose --agent .qflow/agents/coder.json "Fix the bug in auth.js"

# Debug mode
q chat --debug --agent .qflow/agents/planner.json "Create implementation plan"

# Check Q CLI version
q --version

# View Q CLI configuration
q config list

# ==============================================================================
# ADVANCED USAGE
# ==============================================================================

# Pipe input to Q CLI
echo "Refactor this function to use async/await" | q chat --agent .qflow/agents/coder.json

# Combine with git commands
git diff | q chat --agent .qflow/agents/reviewer.json "Review these changes"

# Save output to file
q chat \
  --agent .qflow/agents/documenter.json \
  --no-interactive \
  "Generate API documentation" \
  > docs/API.md

# ==============================================================================
# HELPER FUNCTIONS
# ==============================================================================

# Function: Run Q Flow agent with error handling
run_agent() {
  local agent=$1
  local prompt=$2
  local tools=$3

  if ! q chat \
    --agent ".qflow/agents/${agent}.json" \
    --trust-tools="${tools}" \
    --no-interactive \
    "${prompt}"; then
    echo "Error: Agent ${agent} failed"
    return 1
  fi
}

# Example usage of helper function
run_agent "planner" "Create plan for new feature" "fs_read,@git/git_status"

# Function: Chain multiple agents
chain_agents() {
  local result=""

  # Plan
  result=$(run_agent "planner" "$1" "fs_read,@git/git_status")

  # Implement
  result=$(run_agent "coder" "Implement: $result" "fs_read,fs_write,@git/git_diff")

  # Test
  result=$(run_agent "tester" "Test: $result" "fs_read,fs_write,execute_bash")

  # Review
  result=$(run_agent "reviewer" "Review: $result" "fs_read,@git/git_diff")

  echo "$result"
}

# ==============================================================================
# CONFIGURATION EXAMPLES
# ==============================================================================

# Set default agent
q config set default-agent .qflow/agents/coder.json

# Set default trust level
q config set default-trust workspace

# Configure timeout
q config set timeout 300000

# ==============================================================================
# ERROR HANDLING
# ==============================================================================

# Retry on failure
MAX_RETRIES=3
RETRY_COUNT=0

while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
  if q chat --agent .qflow/agents/coder.json --no-interactive "Fix compilation errors"; then
    echo "Success!"
    break
  else
    echo "Attempt $((RETRY_COUNT + 1)) failed, retrying..."
    RETRY_COUNT=$((RETRY_COUNT + 1))
    sleep 5
  fi
done

# ==============================================================================
# NOTES
# ==============================================================================

# - Always use --no-interactive for automation and CI/CD
# - Trust only necessary tools for security
# - Use custom agents for specialized tasks
# - Register MCP servers before using them in agents
# - Check agent configuration files for tool requirements
# - Monitor token usage for cost optimization
# - Use --output-format=json for programmatic parsing
# - Implement proper error handling in production scripts
