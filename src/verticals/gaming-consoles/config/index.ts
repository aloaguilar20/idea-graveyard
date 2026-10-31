import { VerticalPack } from '../../../types/vertical';

export const gamingConsolesVertical: VerticalPack = {
  id: 'gaming_consoles',
  name: 'Gaming Consoles',
  description: 'Analyze gaming consoles and handheld devices',
  
  attemptDefinition: {
    what: 'A gaming console or handheld device',
    lifespan: { min: 2, max: 12 },
    successMetrics: ['units_sold', 'exclusive_titles', 'market_share', 'lifetime']
  },
  
  dataSources: [
    {
      id: 'wikipedia',
      name: 'Wikipedia',
      mcp: 'fetch', // Use standard fetch MCP
      priority: 'high',
      usage: ['launch_dates', 'discontinuation', 'sales_figures']
    },
    {
      id: 'wayback',
      name: 'Wayback Machine',
      mcp: 'wayback',
      priority: 'high',
      usage: ['marketing_evolution', 'official_site_changes']
    },
    {
      id: 'vgchartz',
      name: 'VGChartz',
      mcp: null, // Custom scraper respecting robots.txt
      priority: 'medium',
      usage: ['sales_data', 'game_libraries']
    },
    {
      id: 'github',
      name: 'GitHub',
      mcp: 'github',
      priority: 'low',
      usage: ['homebrew_activity', 'emulator_development']
    }
  ],
  
  statusStates: {
    active: ['in_production', 'supported', 'receiving_games'],
    inactive: ['discontinued', 'end_of_life', 'unsupported'],
    special: ['limited_edition', 'revision', 'virtual_console', 'retro_rerelease']
  },
  
  agents: {
    discoverer: {
      name: 'console-peer-discovery',
      prompt: 'Find gaming consoles similar to {input} by: generation, price point, target audience, specs, manufacturer'
    },
    forensic: {
      name: 'console-forensic',
      prompt: 'Determine status using: last game release date, manufacturer announcements, retail availability, official support end date'
    },
    pattern_analyzer: {
      name: 'console-survivor-patterns',
      prompt: 'Analyze successful consoles for: launch lineup strength, price drops timeline, exclusive titles strategy, online service evolution'
    }
  },
  
  ui: {
    icon: '🎮',
    color: '#8b5cf6',
    terminology: {
      peer: 'competing console',
      died: 'discontinued',
      survivor: 'successful console',
      launch_channel: 'launch lineup',
      base_rate: 'market success rate'
    },
    visualizations: ['timeline', 'specs_comparison', 'sales_curve', 'generation_map']
  }
};
