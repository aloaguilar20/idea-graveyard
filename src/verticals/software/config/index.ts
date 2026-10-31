import { VerticalPack } from '../../../types/vertical';

export const softwareVertical: VerticalPack = {
  id: 'software',
  name: 'Software & Startups',
  description: 'Analyze software products, SaaS apps, and startups',
  
  attemptDefinition: {
    what: 'A software product or startup',
    lifespan: { min: 0.5, max: 15 },
    successMetrics: ['users', 'revenue', 'github_stars', 'funding']
  },
  
  dataSources: [
    {
      id: 'wayback',
      name: 'Wayback Machine',
      mcp: 'wayback',
      priority: 'high',
      usage: ['snapshots', 'death_dates', 'evolution']
    },
    {
      id: 'hackernews',
      name: 'Hacker News',
      mcp: 'hackernews',
      priority: 'high',
      usage: ['launches', 'show_hn', 'shutdown_announcements']
    },
    {
      id: 'github',
      name: 'GitHub',
      mcp: 'github',
      priority: 'medium',
      usage: ['last_commit', 'stars', 'archived_status']
    },
    {
      id: 'producthunt',
      name: 'Product Hunt API',
      mcp: null, // Use direct API with permission
      priority: 'low',
      usage: ['launch_votes', 'comments']
    }
  ],
  
  statusStates: {
    active: ['active', 'growing', 'stable'],
    inactive: ['shut_down', 'abandoned', 'dormant'],
    special: ['acquired', 'pivoted', 'open_sourced', 'merged']
  },
  
  agents: {
    discoverer: {
      name: 'software-peer-discovery',
      prompt: 'Find software products similar to {input} based on: problem solved, target audience, technology stack, and business model'
    },
    forensic: {
      name: 'software-forensic',
      prompt: 'Determine status using: last Wayback snapshot, last GitHub commit, domain status, HN shutdown posts, social media announcements'
    },
    pattern_analyzer: {
      name: 'software-survivor-patterns',
      prompt: 'Analyze survivors for: pricing evolution, messaging changes, launch channels, feature pivots, market timing'
    }
  },
  
  ui: {
    icon: '💻',
    color: '#3b82f6',
    terminology: {
      peer: 'similar product',
      died: 'shut down',
      survivor: 'active product',
      launch_channel: 'launch strategy',
      base_rate: 'survival rate'
    },
    visualizations: ['timeline', 'before_after_slider', 'graveyard_3d', 'pricing_evolution']
  }
};
