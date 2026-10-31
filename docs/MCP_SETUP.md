# MCP Servers Configuration

Para configurar los MCP servers necesarios, edita manualmente `.kiro/settings/mcp.json` o usa la UI de Kiro.

## Required MCP Servers

```json
{
  "mcpServers": {
    "puppeteer-screenshots": {
      "command": "npx",
      "args": ["-y", "@executeautomation/mcp-server-puppeteer"],
      "disabled": false
    },
    "wayback": {
      "command": "npx",
      "args": ["-y", "mcp-wayback-machine"],
      "disabled": false
    },
    "hackernews": {
      "command": "npx",
      "args": ["-y", "@amithraravi/mcp-server-hackernews"],
      "disabled": false
    },
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_TOKEN": "${GITHUB_TOKEN}"
      },
      "disabled": false
    },
    "memory": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-memory"],
      "disabled": false
    }
  }
}
```

## Environment Variables

Set these in your environment or `.env` file:

- `GITHUB_TOKEN`: GitHub personal access token for API access
- `FIGMA_API_KEY`: (Optional) For UI design integration

## Testing MCP Setup

After configuration, test each server:

```bash
# Test Wayback
npx @modelcontextprotocol/inspector npx mcp-wayback-machine

# Test Puppeteer
npx @modelcontextprotocol/inspector npx @executeautomation/mcp-server-puppeteer

# Test Hacker News
npx @modelcontextprotocol/inspector npx @amithraravi/mcp-server-hackernews
```
