export interface VerticalPack {
  id: string;
  name: string;
  description: string;
  
  attemptDefinition: {
    what: string;
    lifespan: { min: number; max: number };
    successMetrics: string[];
  };
  
  dataSources: DataSource[];
  statusStates: StatusStates;
  agents: AgentConfigs;
  ui: UICustomization;
}

export interface DataSource {
  id: string;
  name: string;
  mcp: string | null; // MCP server name or null if custom
  priority: 'high' | 'medium' | 'low';
  usage: string[]; // What this source is used for
}

export interface StatusStates {
  active: string[];
  inactive: string[];
  special: string[];
}

export interface AgentConfigs {
  discoverer: {
    name: string;
    prompt: string;
  };
  forensic: {
    name: string;
    prompt: string;
  };
  pattern_analyzer: {
    name: string;
    prompt: string;
  };
}

export interface UICustomization {
  icon: string;
  color: string;
  terminology: Record<string, string>;
  visualizations: VisualizationType[];
}

export type VisualizationType = 
  | 'timeline'
  | 'before_after_slider'
  | 'graveyard_3d'
  | 'specs_comparison'
  | 'pricing_evolution'
  | 'sales_curve'
  | 'generation_map';
