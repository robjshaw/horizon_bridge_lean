export interface HorizonConfig {
  shopify: {
    store: string;           // mystore.myshopify.com
    themeId?: string;        // Theme ID for deployment
    accessToken: string;     // Private app access token
    cliPath?: string;        // Custom Shopify CLI path
  };
  build: {
    srcDir: string;          // Source JSX components directory
    outputDir: string;       // Compiled theme output directory
    assetsDir?: string;      // Static assets directory
  };
  dev: {
    port?: number;           // Dev server port
    hotReload: boolean;      // Enable hot reload
    openBrowser?: boolean;   // Auto-open browser
  };
  deploy: {
    backup?: boolean;        // Backup theme before deploy
    lint?: boolean;          // Run theme check before deploy
  };
}

export interface CLIOptions {
  verbose?: boolean;
  config?: string;
  dryRun?: boolean;
}

export interface InitOptions {
  name?: string;
  template?: string;
  skipInstall?: boolean;
}

export interface ConfigOptions {
  store?: string;
  accessToken?: string;
  themeId?: string;
  interactive?: boolean;
  list?: boolean;
}

