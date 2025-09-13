# Horizon Bridge Lean - Implementation Plan

## Project Structure & Technology Stack

### Core Technologies
- **Runtime:** Node.js 18+ with TypeScript
- **CLI Framework:** Commander.js for command parsing
- **JSX Parsing:** @babel/parser + @babel/traverse for AST manipulation
- **File Watching:** Chokidar for development file monitoring
- **Logging:** Pino with pino-pretty for structured developer logging
- **Configuration:** Cosmiconfig for flexible config file support
- **Testing:** Jest + @types/jest for unit testing
- **Build:** TSC for TypeScript compilation, ESBuild for fast bundling

### Project Structure
```
horizon-bridge-lean/
├── src/
│   ├── cli/                    # CLI entry points and command definitions
│   │   ├── index.ts           # Main CLI entry
│   │   ├── commands/          # Individual command implementations
│   │   │   ├── init.ts
│   │   │   ├── dev.ts
│   │   │   ├── build.ts
│   │   │   ├── deploy.ts
│   │   │   └── config.ts
│   │   └── utils/             # CLI utilities
│   ├── core/                  # Core business logic
│   │   ├── parser/            # JSX parsing and AST manipulation
│   │   ├── compiler/          # JSX → Liquid/JSON transformation
│   │   ├── schema/            # Schema validation and mapping
│   │   ├── watcher/           # File watching and hot reload
│   │   └── deployer/          # Shopify deployment integration
│   ├── config/                # Configuration management
│   ├── logger/                # Logging setup and utilities
│   └── types/                 # TypeScript type definitions
├── templates/                 # Project scaffolding templates
├── docs/                     # Documentation
├── tests/                    # Test suites
└── examples/                 # Example projects and components
```

---

## Phase 1: CLI Foundation & Configuration (Week 1-2)

### 1.1 Core CLI Infrastructure
**Files to create:**
- `src/cli/index.ts` - Main CLI entry point with Commander.js
- `src/cli/commands/init.ts` - Project scaffolding command
- `src/cli/commands/config.ts` - Configuration management
- `src/config/manager.ts` - Configuration file handling with cosmiconfig
- `src/logger/index.ts` - Pino logger setup with pretty printing

**Key Features:**
- Command structure: `hzb init`, `hzb config`, `hzb --help`
- Project initialization with template scaffolding
- Interactive configuration setup for Shopify credentials
- Environment validation (Node.js version, Shopify CLI presence)

### 1.2 Configuration Schema
**Configuration file format (`horizon.config.js`):**
```typescript
interface HorizonConfig {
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
```

### 1.3 Project Templates
**Template structure for `hzb init`:**
```
new-project/
├── src/
│   ├── components/
│   │   ├── ProductCard.jsx
│   │   └── Header.jsx
│   ├── sections/
│   │   └── hero.jsx
│   └── layout/
│       └── theme.liquid
├── assets/
├── horizon.config.js
├── package.json
└── README.md
```

---

## Phase 2: JSX Parsing & Compilation Pipeline (Week 3-4)

### 2.1 JSX Parser Module
**Files to create:**
- `src/core/parser/jsx-parser.ts` - Babel-based JSX AST parsing
- `src/core/parser/component-analyzer.ts` - Extract props, settings, and structure
- `src/core/schema/horizon-schema.ts` - Shopify Horizon schema definitions
- `src/types/component.ts` - Component type definitions

**Parser Features:**
- Parse JSX files to AST using @babel/parser
- Extract component props as Shopify settings schema
- Identify component structure and dependencies
- Validate JSX against Horizon theme constraints

### 2.2 Compilation Engine
**Files to create:**
- `src/core/compiler/liquid-generator.ts` - Generate Liquid templates from JSX
- `src/core/compiler/schema-generator.ts` - Generate JSON schema files
- `src/core/compiler/asset-processor.ts` - Handle CSS/JS assets
- `src/core/compiler/template-mapper.ts` - Map JSX components to Shopify templates

**Compilation Process:**
1. **JSX Analysis:** Parse component files and extract metadata
2. **Schema Generation:** Convert component props to Shopify settings JSON
3. **Liquid Generation:** Transform JSX elements to Liquid syntax
4. **Asset Processing:** Bundle and optimize CSS/JS files
5. **Output Writing:** Write files in Shopify theme structure

### 2.3 Component Schema Definition
**Abstract component schema for developers:**
```typescript
interface ComponentSchema {
  name: string;
  category: 'section' | 'block' | 'snippet';
  settings: ComponentSetting[];
  presets?: ComponentPreset[];
  blocks?: ComponentBlock[];
}

interface ComponentSetting {
  id: string;
  type: 'text' | 'number' | 'checkbox' | 'select' | 'image' | 'url';
  label: string;
  default?: any;
  info?: string;
  options?: { label: string; value: string }[];
}
```

---

## Phase 3: Development Server & Hot Reload (Week 5-6)

### 3.1 File Watcher System
**Files to create:**
- `src/core/watcher/file-watcher.ts` - Chokidar-based file watching
- `src/core/watcher/rebuild-manager.ts` - Debounced rebuild coordination
- `src/cli/commands/dev.ts` - Development server command
- `src/core/watcher/hot-reload.ts` - Browser refresh integration

**Development Features:**
- Watch JSX/component files for changes
- Debounced compilation on file changes (300ms delay)
- Integration with Shopify CLI `shopify theme dev`
- Live browser refresh using WebSocket or theme-hot-reload
- Real-time error reporting and recovery

### 3.2 Development Server Integration
**Development workflow:**
1. Start file watcher on source directory
2. Perform initial build and validation
3. Launch Shopify CLI dev server
4. Monitor for file changes and rebuild
5. Notify browser for hot reload
6. Stream logs to developer terminal

### 3.3 Error Handling & Developer Experience
- Detailed error messages with file locations and suggestions
- Graceful failure recovery in development mode
- Progress indicators for long operations
- Clear logging of all development actions

---

## Phase 4: Deployment & CI/CD Integration (Week 7-8)

### 4.1 Deployment Pipeline
**Files to create:**
- `src/cli/commands/deploy.ts` - Deployment command implementation
- `src/core/deployer/shopify-deployer.ts` - Shopify CLI integration
- `src/core/deployer/backup-manager.ts` - Theme backup functionality
- `src/core/deployer/validation.ts` - Pre-deployment validation

**Deployment Features:**
- Build validation before deployment
- Optional theme backup before deployment
- Integration with `shopify theme push`
- Deployment progress tracking and logging
- Rollback capability on deployment failure

### 4.2 CI/CD Templates
**GitHub Actions workflow template:**
```yaml
name: Deploy Shopify Theme
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npx hzb build
      - run: npx hzb lint
      - name: Deploy to Shopify
        if: github.ref == 'refs/heads/main'
        run: npx hzb deploy
        env:
          SHOPIFY_ACCESS_TOKEN: ${{ secrets.SHOPIFY_ACCESS_TOKEN }}
```

### 4.3 Multi-Environment Support
- Support for multiple Shopify stores/themes
- Environment-specific configuration
- Staging vs production deployment workflows

---

## Implementation Timeline

### Week 1-2: Foundation
- [ ] CLI infrastructure with Commander.js
- [ ] Configuration management system
- [ ] Project scaffolding and templates
- [ ] Logging infrastructure with Pino
- [ ] Basic `init` and `config` commands

### Week 3-4: Core Compilation
- [ ] JSX parser using Babel
- [ ] Component schema extraction
- [ ] Liquid template generation
- [ ] JSON schema generation
- [ ] Basic `build` command

### Week 5-6: Development Experience
- [ ] File watching with Chokidar
- [ ] Hot reload integration
- [ ] Shopify CLI dev server integration
- [ ] `dev` command with live preview
- [ ] Error handling and recovery

### Week 7-8: Deployment & Polish
- [ ] Deployment pipeline
- [ ] Shopify CLI integration for deploy
- [ ] GitHub Actions templates
- [ ] Documentation and examples
- [ ] Testing and bug fixes

---

## Technical Considerations

### Performance Optimizations
- Incremental compilation (only rebuild changed components)
- Parallel processing for multiple components
- Efficient file watching with ignore patterns
- Caching of compiled templates

### Error Handling Strategy
- Graceful degradation in development mode
- Detailed error messages with context
- Recovery suggestions for common issues
- Validation at multiple pipeline stages

### Extensibility Points
- Plugin system for custom transformations
- Configurable compilation rules
- Custom schema validators
- Deploy hooks and callbacks

### Testing Strategy
- Unit tests for parser and compiler
- Integration tests for CLI commands
- End-to-end tests with sample projects
- Performance benchmarks

---

## Success Metrics

### Developer Experience
- Time to initialize new project < 2 minutes
- Hot reload response time < 500ms
- Build time for typical project < 10 seconds
- Clear error messages with actionable solutions

### Feature Completeness
- Support for all major Shopify Horizon features
- Compatibility with existing Shopify CLI workflows
- Reliable deployment with rollback capability
- Comprehensive documentation and examples

### Code Quality
- TypeScript strict mode compliance
- 90%+ test coverage
- Automated linting and formatting
- Clear separation of concerns in architecture