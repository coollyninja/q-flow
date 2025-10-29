# Migration Guide

Guide for migrating to Claude Flow for Amazon Q Developer.

## Overview

This section provides migration guidance for teams moving from Claude Code to Amazon Q Developer, upgrading Claude Flow versions, or transitioning between deployment modes.

## Migration Scenarios

### Scenario 1: Claude Code to Amazon Q Developer
- [Migration Overview](./OVERVIEW.md) - Key differences and strategy
- [Tool Mapping](./TOOL_MAPPING.md) - Claude Code to MCP tool mapping
- [Workflow Translation](./WORKFLOWS.md) - Workflow conversion
- [Testing Migration](./TESTING.md) - Validation approach
- [Best Practices](./BEST_PRACTICES.md) - Migration best practices

### Scenario 2: Version Upgrades
- [Version History](./VERSION_HISTORY.md) - Version changes
- [Breaking Changes](./BREAKING_CHANGES.md) - Breaking changes
- [Upgrade Guide](./UPGRADE_GUIDE.md) - Upgrade procedures

### Scenario 3: Deployment Mode Changes
- STDIO to HTTP migration
- HTTP to Kubernetes migration
- Single instance to distributed

## Quick Reference

### Claude Code to Q Developer

| Claude Code | Amazon Q Developer | Notes |
|-------------|-------------------|-------|
| Direct tool access | MCP tools | Through MCP server |
| Implicit permissions | Explicit allow-lists | Configuration required |
| Session state | ReasoningBank | Persistent memory |
| Desktop only | STDIO or HTTP | Deployment options |
| User context | Enterprise controls | Fine-grained security |

**See**: [Tool Mapping](./TOOL_MAPPING.md)

### Version Migration

| From | To | Effort | Breaking Changes |
|------|-----|--------|------------------|
| v2.6.x | v2.7.x | Low | Minor config changes |
| v2.5.x | v2.7.x | Medium | Tool signature changes |
| v2.x | v3.x | High | Major architecture changes |

**See**: [Version History](./VERSION_HISTORY.md)

## Migration Checklist

### Pre-Migration

- [ ] Review current usage patterns
- [ ] Identify all tools and agents used
- [ ] Document custom workflows
- [ ] Back up configurations and data
- [ ] Test in staging environment
- [ ] Plan rollback procedure

### Migration

- [ ] Deploy MCP server
- [ ] Configure Q Developer
- [ ] Migrate configurations
- [ ] Update workflows
- [ ] Test all functionality
- [ ] Train team on new patterns

### Post-Migration

- [ ] Monitor for issues
- [ ] Gather feedback
- [ ] Optimize performance
- [ ] Update documentation
- [ ] Decommission old system
- [ ] Post-mortem review

## Next Steps

Choose your migration path:

1. **From Claude Code**: [Migration Overview](./OVERVIEW.md)
2. **Version Upgrade**: [Upgrade Guide](./UPGRADE_GUIDE.md)
3. **Deployment Change**: Contact for guidance

## See Also

- [Getting Started](../getting-started/README.md) - New installation
- [Operations](../operations/README.md) - Deployment patterns
- [Complete Index](../INDEX.md) - All documentation

---

**Last Updated**: 2025-10-28
**Version**: 2.7.15
**Status**: Stable
