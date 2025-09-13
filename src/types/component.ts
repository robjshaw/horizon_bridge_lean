export interface ComponentSetting {
  id: string;
  type: 'text' | 'textarea' | 'number' | 'checkbox' | 'select' | 'image_picker' | 'url' | 'color' | 'font_picker' | 'range';
  label: string;
  default?: any;
  info?: string;
  options?: { label: string; value: string }[];
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}

export interface ComponentBlock {
  type: string;
  name: string;
  settings?: ComponentSetting[];
}

export interface ComponentPreset {
  name: string;
  settings?: Record<string, any>;
  blocks?: ComponentBlock[];
}

export interface ComponentSchema {
  name: string;
  tag?: string;
  category: 'section' | 'block' | 'snippet';
  class?: string;
  limit?: number;
  settings?: ComponentSetting[];
  blocks?: ComponentBlock[];
  presets?: ComponentPreset[];
  default?: ComponentPreset;
  templates?: string[];
  locales?: Record<string, any>;
  enabled_on?: {
    templates?: string[];
    groups?: string[];
  };
  disabled_on?: {
    templates?: string[];
    groups?: string[];
  };
}

export interface ParsedComponent {
  name: string;
  filePath: string;
  exportedName: string;
  schema: ComponentSchema;
  jsxCode: string;
  props: ComponentProp[];
  imports: string[];
  dependencies: string[];
}

export interface ComponentProp {
  name: string;
  type: string;
  optional: boolean;
  defaultValue?: any;
  description?: string;
}

export interface CompilationResult {
  success: boolean;
  componentsProcessed: number;
  liquidTemplate: string;
  schemaJson: string;
  assets: AssetFile[];
  errors: string[];
  warnings: string[];
}

export interface AssetFile {
  path: string;
  content: string;
  type: 'css' | 'js' | 'image' | 'font' | 'other';
}

export interface CompilationError {
  type: 'parse' | 'transform' | 'validation' | 'asset';
  message: string;
  file?: string;
  line?: number;
  column?: number;
  code?: string;
}

export interface BuildOptions {
  srcDir: string;
  outputDir: string;
  assetsDir?: string;
  minify?: boolean;
  sourceMaps?: boolean;
  watch?: boolean;
  verbose?: boolean;
}

export interface CompilerContext {
  config: any;
  options: BuildOptions;
  logger: any;
  components: Map<string, ParsedComponent>;
  assets: Map<string, AssetFile>;
}