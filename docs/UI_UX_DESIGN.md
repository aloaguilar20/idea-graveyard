# 🎨 UI/UX Design - Idea Graveyard

## Visual Concept: "Time-Traveling Forensics Lab"

The interface combines three key elements:
1. **Forensic aesthetic** - Tombstones, evidence, scientific analysis
2. **Time travel** - Visual Wayback Machine integration
3. **Data as storytelling** - Patterns emerging from history

---

## 🎯 Design Principles

### 1. **Evidence-First UI**
Every visual element must have its source clearly visible:
- Evidence badges (💎💎💎 → 🔮) on each claim
- Direct links to sources on hover
- Coverage reports always visible

### 2. **Visual Narrative**
Don't just show data, tell the story:
- Before/After sliders show evolution
- Interactive timeline marks key moments
- 3D Graveyard makes exploration memorable

### 3. **Progressive Disclosure**
Information in layers:
- Quick view: Key numbers + base rate
- Medium view: Gaps + patterns
- Deep view: Complete evidence canvas

---

## 📱 Platforms and Technologies

### Web App (Primary)
```typescript
Stack:
- Vite + React 18 + TypeScript
- Three.js / React-Three-Fiber (3D visualizations)
- TailwindCSS (styling)
- Recharts (2D charts)
- Zustand (state management)

MCPs Used:
- Puppeteer MCP → Product and peer screenshots
- Wayback MCP → Historical snapshots
- GitHub MCP → Repo data
- Hacker News MCP → Launch posts
```

### Desktop App (Tauri)
```typescript
Additional advantages:
- Heavier analysis (more RAM available)
- Local cache of Wayback snapshots
- High-quality PDF export
- Real-time Surveillance Dashboard
- Global hotkey: Cmd+Shift+G
```

### Mobile (Future - React Native)
```typescript
Reduced features:
- Quick analysis mode only
- Read-only reports
- Surveillance notifications
```

---

## 🎨 Design System

### Color Palette

```css
/* Status Colors */
--color-alive: #10b981;      /* Green - Active products */
--color-dead: #6b7280;       /* Gray - Inactive */
--color-acquired: #f59e0b;   /* Amber - Acquired */
--color-unknown: #9ca3af;    /* Light gray */

/* Evidence Strength */
--color-strong: #059669;     /* Emerald - 💎💎💎 */
--color-moderate: #3b82f6;   /* Blue - 💎💎 */
--color-weak: #eab308;       /* Yellow - 💎 */
--color-speculative: #9d4edd; /* Purple - 🔮 */

/* Priority */
--color-high: #dc2626;       /* Red */
--color-medium: #f59e0b;     /* Amber */
--color-low: #10b981;        /* Green */

/* Base */
--color-bg-light: #ffffff;
--color-bg-dark: #0a0a0a;
--color-accent: #3b82f6;
```

### Typography

```css
/* Headers - Playfair Display (serif, forensic) */
font-family: 'Playfair Display', serif;
/* Use for: h1, h2, section titles */

/* Body - Inter (sans-serif, modern) */
font-family: 'Inter', sans-serif;
/* Use for: body text, UI elements */

/* Data/Code - JetBrains Mono */
font-family: 'JetBrains Mono', monospace;
/* Use for: dates, URLs, evidence links, metrics */
```

### Spacing Scale (Tailwind)
```
0.5 = 2px   → Tight elements
1   = 4px   → Component padding
2   = 8px   → Small gaps
3   = 12px  → Default gap
4   = 16px  → Section spacing
6   = 24px  → Large spacing
8   = 32px  → Section dividers
12  = 48px  → Major sections
```

---

## 🧩 Component Library

### 1. **GraveyardView3D**
```typescript
Props:
- peers: Peer[]
- onPeerClick: (peer) => void

Features:
- Three.js scene with tombstones/buildings
- Height = years of life
- Color = status (green/gray/amber)
- Hover shows name
- Click opens modal with complete autopsy
- OrbitControls for navigation

MCP used: None (generated geometry)
```

### 2. **BeforeAfterSlider**
```typescript
Props:
- productName: string
- beforeSnapshot: Snapshot
- afterSnapshot: Snapshot
- impactMetrics?: Metric[]

Features:
- Drag slider to compare
- Side-by-side screenshots
- List of specific changes
- Links to original Wayback captures
- Impact metrics (stars, users, etc.)

MCPs used:
- Wayback MCP → Get snapshots
- Puppeteer MCP → Capture screenshots if Wayback lacks image
```

### 3. **EvidenceStrengthBadge**
```typescript
Props:
- strength: 'strong' | 'moderate' | 'weak' | 'speculative'
- sourceCount: number
- sources?: Array<{url, date}>
- showTooltip?: boolean

Visual:
💎💎💎 Strong   - Green, 3+ sources
💎💎   Moderate - Blue, 2 sources
💎     Weak     - Yellow, 1 source
🔮     Speculative - Purple, AI inference

Hover: Tooltip with source list
```

### 4. **CoachingInterface**
```typescript
Props:
- productUrl: string
- onComplete: (summary) => void

Layout:
┌──────────────┬──────────────────┐
│   Chat       │  Evidence Canvas │
│   Panel      │                  │
│   (60%)      │  (40%)          │
└──────────────┴──────────────────┘

Features:
- Conversational flow
- Quick response buttons
- Evidence added to canvas in real-time
- Streaming responses
- Cost indicator in footer

MCPs used:
- All (agent calls what it needs)
```

### 5. **AnalysisReport**
```typescript
Props:
- productUrl, productName
- baseRate: { total, active, inactive, median }
- gaps: Gap[]
- recommendations: Recommendation[]
- survivors: Survivor[]

Sections:
1. Executive Summary (cards with key numbers)
2. Gap Analysis (list with evidence badges)
3. Survivor Evolution (before/after sliders)
4. Recommendations (priority + evidence)
5. Coverage Report (sources + cost)

Exportable: PDF, Markdown, JSON
```

### 6. **VerticalSelector**
```typescript
Props: None (uses context)

Features:
- Grid of cards by industry
- Icon + name + description
- Hover shows data sources
- Visual selected state
- "Continue with X" button

Initial verticals:
- 💻 Software (default)
- 🎮 Gaming Consoles
- 📱 Mobile Phones (coming soon)
- ⚡ Electric Vehicles (coming soon)
```

---

## 📐 Key Layouts

### Homepage
```
┌─────────────────────────────────────────┐
│  🪦 Idea Graveyard    [Mode] [Settings] │
├─────────────────────────────────────────┤
│                                         │
│  ┌───────────────────────────────────┐ │
│  │ Enter URL or describe idea...     │ │
│  └───────────────────────────────────┘ │
│          [Analyze]  [Coach Me]         │
│                                         │
│  Recent Analyses                        │
│  ┌──────┐  ┌──────┐  ┌──────┐         │
│  │ 🪦15 │  │ ✅8  │  │ ⚰️7  │         │
│  │Total │  │Alive│  │ Dead │         │
│  └──────┘  └──────┘  └──────┘         │
│                                         │
│  soferbible.app           2h ago       │
│  Base Rate: 35% survival               │
│  4 gaps identified                     │
└─────────────────────────────────────────┘
```

### Analysis View (Report Mode)
```
┌─────────────────────────────────────────┐
│  ← Back    soferbible.app    [Export]  │
├─────────────────────────────────────────┤
│  📊 Executive Summary                   │
│  [15 attempts] [35% survival] [3.2yrs] │
│                                         │
│  🔍 Gap Analysis                        │
│  ┌───────────────────────────────┐     │
│  │ Messaging Gap         💎💎💎    │     │
│  │ 7/8 survivors use action-     │     │
│  │ oriented headlines            │     │
│  └───────────────────────────────┘     │
│                                         │
│  📈 Survivor Evolution                  │
│  [Before/After Slider Component]       │
│                                         │
│  💡 Recommendations                     │
│  [Priority list with evidence]         │
│                                         │
│  📋 Coverage Report                     │
│  [Sources + Cost + Duration]           │
└─────────────────────────────────────────┘
```

### 3D Graveyard View
```
┌─────────────────────────────────────────┐
│  🪦 The Graveyard    [2D View] [Filter] │
├─────────────────────────────────────────┤
│                                         │
│     🎮                                  │
│  ╔═══╗    [3D Interactive Scene]       │
│  ║   ║  💀                              │
│  ╚═══╝     Orbit controls enabled      │
│             Click tombstone → details   │
│                                         │
│  ✅ Active: 8  ⚰️ Inactive: 7           │
└─────────────────────────────────────────┘
```

---

## 🎬 Animations & Interactions

### Entry Animations
```css
/* Tombstones emerge from ground */
@keyframes emerge {
  from {
    transform: translateY(100px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

/* Timeline draws progressively */
@keyframes drawLine {
  from { stroke-dashoffset: 1000; }
  to { stroke-dashoffset: 0; }
}

/* Evidence badge pulses when strong */
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}
```

### Hover States
- **Tombstone**: Levitates slightly + shows label
- **Evidence badge**: Tooltip with sources
- **Peer card**: Border glow + elevate shadow
- **Before/After slider**: Cursor changes to ew-resize

### Loading States
```typescript
// Skeleton screens while loading
<div className="animate-pulse">
  <div className="h-4 bg-gray-300 rounded w-3/4 mb-2" />
  <div className="h-4 bg-gray-300 rounded w-1/2" />
</div>

// Progress bar for long analysis
<div className="w-full bg-gray-200 rounded">
  <div 
    className="bg-blue-600 h-2 rounded transition-all"
    style={{ width: `${progress}%` }}
  />
</div>
```

---

## 🔧 MCP Integration Points

### Puppeteer MCP (Screenshots)
```typescript
// Tool: screenshot-analyzer
await mcp.puppeteer.screenshot({
  url: peerUrl,
  viewport: { width: 1920, height: 1080 },
  fullPage: true
});

// Used in:
- BeforeAfterSlider (if Wayback lacks image)
- Peer comparison cards
- Real-time MVP analysis
```

### Wayback MCP (Historical Data)
```typescript
// Tool: wayback-timeline
await mcp.wayback.getSnapshots({
  url: productUrl,
  from: '2020-01-01',
  to: '2025-12-31'
});

// Used in:
- BeforeAfterSlider (historical images)
- Change detection
- Death date estimation
- Homepage evolution
```

### GitHub MCP (Repo Data)
```typescript
// Tool: github-repo-info
await mcp.github.getRepo({
  owner: 'user',
  repo: 'project'
});

// Used in:
- Last commit date (forensic status)
- Stars trajectory
- Archived status detection
- Open source vertical
```

### Hacker News MCP (Launch Data)
```typescript
// Tool: hn-search
await mcp.hackernews.search({
  query: productName,
  tags: 'show_hn'
});

// Used in:
- Launch channel identification
- Community reaction analysis
- Shutdown announcements
- Show HN trajectory
```

---

## 🎨 Example Screens (Mock Data)

### Example: Gaming Console Analysis

```typescript
const mockData = {
  productName: "Steam Deck",
  vertical: "gaming_consoles",
  baseRate: {
    total: 23,
    active: 4,
    inactive: 19,
    medianLifespan: 5.2
  },
  gaps: [
    {
      category: "Launch Lineup",
      description: "Your console has 8 exclusive titles at launch. Survivors averaged 15.",
      evidence: [
        "PS5: 12 exclusives at launch (2020)",
        "Xbox Series X: 18 exclusives (2020)",
        "Switch: 21 exclusives (2017)"
      ],
      strength: "strong",
      sources: [
        { url: "https://...", date: "2020-11-10" },
        { url: "https://...", date: "2020-11-10" }
      ]
    }
  ],
  recommendations: [
    {
      priority: "high",
      title: "Expand launch lineup before release",
      description: "All 4 survivors had 12+ exclusive titles at launch. Your 8 titles puts you below the survival threshold.",
      evidence: "4/4 survivors: 12+ exclusives. 15/19 failed: <10 exclusives.",
      examples: [
        "Switch delayed 6 months to reach 21 exclusives",
        "PS5 secured exclusives 2 years pre-launch"
      ]
    }
  ]
};
```

---

## 📊 Responsive Design

### Breakpoints
```css
/* Mobile First */
sm: 640px   /* Small tablets */
md: 768px   /* Tablets */
lg: 1024px  /* Desktops */
xl: 1280px  /* Large desktops */
2xl: 1536px /* Ultra-wide */
```

### Mobile Adaptations
- 3D Graveyard → 2D list with filters
- Coaching split → Stacked (chat on top, canvas below)
- Before/After slider → Swipe gesture instead of drag
- Evidence tooltips → Tap to expand modal

---

## ✅ Accessibility (WCAG AA)

### Keyboard Navigation
```typescript
// All interactive elements keyboard accessible
Tab order: Input → Analyze → Recent items → Settings
Enter: Submit / Activate
Escape: Close modals
Arrow keys: Navigate 3D scene (alternative to mouse)
```

### Screen Readers
```jsx
<button aria-label="Analyze product lifecycle">
  Analyze
</button>

<div role="region" aria-label="Evidence canvas">
  {/* Evidence items */}
</div>
```

### Color Contrast
```
All text: Minimum 4.5:1 ratio
Large text (18pt+): Minimum 3:1 ratio
Icons: Minimum 3:1 ratio against background
```

### Focus Indicators
```css
:focus-visible {
  outline: 2px solid #3b82f6;
  outline-offset: 2px;
}
```

---

## 🎥 Video Demo Strategy

For the hackathon, record:
1. **Landing (10s)**: Drop URL → Quick analysis starts
2. **3D Graveyard (15s)**: Navigate tombstones, click one
3. **Before/After (20s)**: Drag slider showing survivor evolution
4. **Coaching Mode (30s)**: Conversational interaction
5. **Evidence badges (10s)**: Hover to show sources
6. **Vertical switch (15s)**: Software → Gaming Consoles
7. **Report export (10s)**: Generate PDF

Total: ~2min

---

Want me to continue with more components, the Tauri desktop app design, or specific screen mockups?
