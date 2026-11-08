# App Store Analysis Setup

## MCP Server Configuration

To enable app store analysis, add the `app-store` MCP server to your configuration.

### Option 1: Using Kiro IDE

1. Open Command Palette (Cmd/Ctrl + Shift + P)
2. Search for "MCP: Open Settings"
3. Add this server to your `.kiro/settings/mcp.json`:

```json
{
  "mcpServers": {
    "app-store": {
      "command": "node",
      "args": ["mcp-servers/app-store/index.js"],
      "disabled": false,
      "description": "iTunes Search API integration for app store data"
    }
  }
}
```

### Option 2: Manual Edit

Edit `.kiro/settings/mcp.json` and add the `app-store` entry to the `mcpServers` object.

### Option 3: Using MCP UI

1. Open Kiro feature panel
2. Navigate to "MCP Servers" section
3. Click "+ Add Server"
4. Fill in:
   - **Name**: `app-store`
   - **Command**: `node`
   - **Args**: `mcp-servers/app-store/index.js`
   - **Description**: iTunes Search API integration for app store data

## Verify Installation

1. After adding the server, check the MCP Servers view in Kiro
2. The `app-store` server should show as "Connected"
3. Available tools:
   - `search_apps` - Search App Store by keyword
   - `lookup_app` - Get app details by ID
   - `get_top_apps_by_genre` - Get popular apps in a genre
   - `compare_with_top_apps` - Compare app with category leaders

## Usage Example

### In Kiro Session

```
"Analyze this app: https://apps.apple.com/us/app/youversion-bible/id282935706"
```

or

```
"Compare Bible study apps on iOS - what makes the top ones successful?"
```

### Programmatic Usage

```typescript
import { analyzeAppStore } from './src/tools/app-store-analyzer';

const result = await analyzeAppStore('282935706'); // YouVersion Bible
console.log(result.comparison.gaps);
```

## Data Sources

- **iTunes Search API** (Official, Free, No authentication required)
- Rate limit: ~20 requests/minute (respect rate limiting)
- Cache: 7 days (per product rules)
- Cost: $0.00 per analysis

## What You Get

✅ **Facts** (Direct evidence):
- App name, developer, category
- Rating + rating count
- Pricing model
- Release date, last update
- File size, requirements

✅ **Benchmarks** (Comparative analysis):
- Average rating in category
- Average review count
- Pricing strategies (% free vs paid)
- Top 10 performers

✅ **Gaps** (Evidence-based observations):
- Rating differential vs category average
- Review count comparison
- Pricing model alignment
- Update frequency

✅ **Success Patterns** (Observations):
- Common traits of top performers
- Pricing strategies that work
- Update frequency patterns
- Rating distribution

## Limitations

❌ **Not Available**:
- Actual download numbers (developer-only data)
- Revenue estimates (requires paid services)
- Retention/DAU/MAU metrics
- User acquisition channels

💡 **Workarounds**:
- Review count = popularity proxy
- Rating score = quality indicator
- Update frequency = maintenance signal

## Evidence Standards

All analysis follows product evidence rules:

- **Every claim cited**: "Based on 20 apps in Education category"
- **Strength indicators**: 💎 (1 source), 💎💎 (2 sources), 💎💎💎 (3+ sources)
- **Estimate language**: "Review count suggests...", "Rating indicates..."
- **No predictions**: Observations only, never "you will succeed"

## Troubleshooting

### Server won't connect
```bash
# Test server manually
cd mcp-servers/app-store
npm install
node index.js
```

### API rate limit errors
- Wait 60 seconds between requests
- Cache is enabled automatically (7-day TTL)
- Max 1 request per second

### App not found
- Verify the App Store ID is correct
- Check the app is available in US store (default)
- Use `country` parameter for other regions

## Cost Analysis

| Operation | API Calls | Cost | Cache Duration |
|-----------|-----------|------|----------------|
| Lookup single app | 1 | $0 | 7 days |
| Compare with category | 2 | $0 | 7 days |
| Search apps | 1 | $0 | 7 days |

**Total per analysis**: ~$0.00 (iTunes API is free)

## Next Steps

1. Configure the MCP server (above)
2. Test with a known app ID
3. Integrate into your analysis workflow
4. Check the coverage report to see what data was obtained

## Support

- iTunes Search API docs: https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI/
- MCP documentation: https://modelcontextprotocol.io/
- Issues: Create an issue in the repo
