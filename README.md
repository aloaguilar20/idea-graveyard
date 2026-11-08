# 🪦 Idea Graveyard

**Evidence-based product lifecycle analyzer with vertical packs framework**

> Kiroween Hackathon 2026 • Category: to be confirmed (Resurrection recommended)  
> Built with Kiro IDE • Powered by Claude via AWS Bedrock

---

## 🎯 Concept

Write an idea or paste a product URL, and Idea Graveyard finds similar attempts (alive and dead), shows you what survivors changed, how they launched, and where the dead ones diverged — all backed by dated evidence from Wayback, GitHub, Hacker News, and more.

**No predictions. Only patterns observed in the wild.**

---

## ✨ Key Features

### 🤖 Agentic MVP Evaluator
- **Multistep reasoning**: Inspects your page, finds peers, analyzes patterns
- **Multiple modes**: Report (auto), Coaching (conversational), Quick, Deep
- **Tool calling**: 9+ specialized tools for screenshots, scraping, app store analysis
- **Evidence-first**: Every claim cites its source with dates

### 📦 Vertical Packs Framework
Not just for software — analyze **any product with a lifecycle**:
- 💻 **Software/Startups** (default)
- 🎮 **Gaming Consoles**
- 📱 **Mobile Phones**
- ⚡ **Electric Vehicles**
- 🔓 **Open Source Projects**

Each vertical has custom data sources, agents, and terminology.

### 🎨 Innovative UI
- **3D Graveyard**: Navigate tombstones and buildings (Three.js)
- **Before/After Slider**: See how survivors pivoted over time
- **Evidence Strength**: 💎💎💎 → 🔮 indicators
- **App Store Comparison**: Compare with top performers in your category
- **Coaching Canvas**: Split-screen chat + live evidence

### 🔬 Kiro-Powered Development
- **Property-Based Testing**: Ensures no claim lacks evidence
- **Hooks**: Block prohibited sources, validate evidence on save
- **Custom Agents**: forensic, idea-amplifier, devils-advocate, etc.
- **MCP Servers**: Wayback, Puppeteer, GitHub, Hacker News
- **Steering**: Product principles always in context

---

## 🏗️ Architecture

```
Frontend (React + Vite + Three.js)
    ↓
API Layer (Cloudflare Workers)
    ↓
Agentic Orchestration (Claude via Bedrock)
    ├─ mvp-evaluator (central agent)
    ├─ Phase 1: Discovery (forensic, peer-discovery)
    ├─ Phase 2: Analysis (market-context, survivor-patterns)
    └─ Phase 3: Synthesis (idea-amplifier, playbook-generator)
    ↓
Data & Tools (MCP Servers)
    ├─ Wayback Machine
    ├─ Puppeteer (screenshots)
    ├─ Hacker News
    ├─ GitHub
    ├─ App Store (iTunes Search API)
    └─ Memory
    ↓
Storage (D1 + R2 + KV)
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 20+
- uv/uvx for Python MCP servers
- GitHub token (for GitHub MCP)

### Installation

```bash
# Clone repo
git clone https://github.com/yourusername/idea-graveyard
cd idea-graveyard

# Install dependencies
npm install

# Configure MCP servers (see docs/MCP_SETUP.md)
# Edit .kiro/settings/mcp.json or use Kiro UI

# Set environment variables
echo "GITHUB_TOKEN=your_token_here" > .env

# Run dev server
npm run dev
```

### Testing MCP Setup

```bash
# Test Wayback
npx @modelcontextprotocol/inspector npx mcp-wayback-machine

# Test Puppeteer
npx @modelcontextprotocol/inspector npx @executeautomation/mcp-server-puppeteer
```

---

## 📋 Project Structure

```
idea-graveyard/
├── .kiro/
│   ├── agents/          # Custom agents (forensic, idea-amplifier, etc.)
│   ├── hooks/           # Evidence validation, blocked domains
│   ├── steering/        # Product principles, evidence rules
│   └── settings/        # MCP configuration (manual edit)
├── src/
│   ├── agents/          # Agent orchestration logic
│   ├── verticals/       # Vertical packs (software, gaming, etc.)
│   ├── ui/
│   │   ├── components/  # React components
│   │   └── layouts/     # Page layouts
│   ├── tools/           # Agent tools (screenshot, scraper, etc.)
│   └── types/           # TypeScript types
├── tests/
│   └── pbt/             # Property-based tests
├── docs/
│   ├── REQUIREMENTS.md  # Full spec
│   └── MCP_SETUP.md     # MCP configuration guide
└── package.json
```

---

## 🧪 Property-Based Testing

Runs automatically on `Stop` hook to ensure:

1. ✅ Every `StatusClaim` (except unknown) has evidence
2. ✅ No percentages shown if < 8 known peers
3. ✅ Changes have before.date < after.date
4. ✅ No "copy" terminology used
5. ✅ Analysis is idempotent

```bash
npm run test:pbt
```

---

## 🎮 Vertical Packs Example

### Software (Default)
```typescript
{
  dataSources: ['wayback', 'hackernews', 'github'],
  successMetrics: ['users', 'revenue', 'stars'],
  agents: {
    forensic: 'Check last commit, Wayback, HN posts',
    patterns: 'Analyze pricing, messaging, channels'
  }
}
```

### Gaming Consoles
```typescript
{
  dataSources: ['wikipedia', 'wayback', 'vgchartz'],
  successMetrics: ['units_sold', 'exclusive_titles'],
  agents: {
    forensic: 'Last game release, manufacturer announcements',
    patterns: 'Launch lineup, price drops, exclusive strategy'
  }
}
```

---

## 🎯 Hackathon Criteria

### ✅ Frankenstein Category
- Multiple data sources: Wayback, HN, GitHub, Wikipedia
- GitHub repo analysis (commits, stars, archived status)
- Hacker News (launches, Show HN, discussions)
- Wayback Machine (evolution timeline)
- AI synthesis (Claude via Bedrock)

### ✅ Kiro Usage
- **IDE**: Specs, PBT, custom agents
- **Hooks**: Evidence validation, blocked domains
- **Steering**: Product principles always active
- **MCP**: 6 servers (Wayback, Puppeteer, GitHub, HN, App Store, Memory)
- **Agents**: 8 custom agents with tool calling
- **Crew**: Surveillance agent (separate repo)

### ✅ Best Practices
- All code new since Oct 30, 2026
- Public repo with MIT license
- `.kiro/` included
- Evidence-first approach
- Cost controls ($0.50 max per analysis)
- Respects data source ToS

---

## 🏆 Pitch: Framework, Not Just a Tool

**"Idea Graveyard isn't just a product analyzer — it's a framework for evidence-based lifecycle analysis of ANY product in ANY industry."**

- **Today**: Software startups & gaming consoles
- **Tomorrow**: Add your own vertical pack in 1 hour
- **Future**: Marketplace of vertical packs (EVs, pharmaceuticals, restaurants, fashion brands...)

Each vertical = data sources + agents + UI customization  
**Zero changes to core code.**

---

## 📚 Documentation

- [Requirements v0.2](./docs/REQUIREMENTS.md) (Spanish; phased scope)
- [UX/UI north star](./docs/UX_UI.md)
- [Roadmap](./docs/ROADMAP.md)
- [Assessment, Nov 7 2026](./docs/ASSESSMENT_2026-11-07.md)
- [MCP setup](./docs/MCP_SETUP.md)
- [App Store analysis setup](./docs/APP_STORE_SETUP.md) (phase 3)

> This README still describes the v0.1 concept. It will be rewritten for submission once phase 1 ships.

---

## 📜 License

MIT License - see [LICENSE](./LICENSE)

---

## 🙏 Acknowledgments

Built for Kiroween Hackathon 2026  
Powered by:
- Kiro IDE & Kiro Crew
- Claude Sonnet 4.5 via AWS Bedrock
- Model Context Protocol (MCP)
- React Three Fiber
- Internet Archive Wayback Machine

---

**Start analyzing:** `npm run dev`  
**Questions?** Open an issue or check the docs.

🪦 *May your ideas rest in peace... or rise from the grave stronger.*
