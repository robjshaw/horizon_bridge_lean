# **Technical Brief: Phased Development Plan for Shopify JSX Facade CLI**

# **Phase 1: Core CLI Foundation & Configuration**

**Objectives:**

- Develop CLI scaffolding to initialize project templates and configuration.
- Enable explicit configuration for Shopify API access (theme app access tokens, store info).
- Support local development configuration including Shopify CLI path and dev server options.
- Integrate structured, verbose logging using pino-pretty for all CLI operations (init, build, dev, deploy).

**Key Deliverables:**

- CLI commands: init (project setup), config (set Shopify store URL, API keys, CLI paths).
- Config file format (JSON/YAML): keys for store domain, private app API token, theme ID, Shopify CLI executable, dev URL, deploy options.
- pino-pretty integrated for step-by-step logging of CLI user actions, environment validation, and error handling.
- CLI help commands and usage instructions for config and environment setup.

————————

**Phase 2: JSX Parsing and Compile Pipeline**

**Objectives:**

- Build JSX parsing module using Babel/parser; parse user component files to AST.
- Develop mapping engine: transform JSX + abstract theme schema into Horizon-compliant Liquid templates and JSON schema blocks.
- Emit output files in Shopify theme folder structure ready for deployment.
- Implement detailed logging for each parse and compile step with success/failure details and validation feedback.

**Key Deliverables:**

- Robust build command: read JSX, transform to Liquid + schema, write output.
- Logging of transformation stages and any schema compliance warnings/errors.
- Configurable output paths and file naming in config file.
- Logging output includes count of compiled components, warnings, and errors.

————————

**Phase 3: Local Development Server & Hot Reloading**

**Objectives:**

- Create dev command to watch source JSX files, recompile on change, and trigger Shopify CLI preview (shopify theme dev).
- Integrate theme-hot-reload or similar for instant browser refresh on file changes.
- Use pino-pretty logging to clearly communicate rebuilds, file watcher status, and Shopify CLI output.
- Support developer-friendly error notifications and recovery during live dev.

**Key Deliverables:**

- File watcher with debounce on JSX/asset changes.
- Real-time CLI and logging stream in terminal on build and preview updates.
- Config flags for hot reload enable/disable and Shopify CLI dev server config.
- Graceful error handling and restart support in dev mode.

————————

**Phase 4: Deploy & CI/CD Integration**

**Objectives:**

- Build deploy command to push compiled theme to Shopify using Shopify CLI (shopify theme push).
- Enable GitHub Actions workflow templates for automated build, lint, and deploy processes on pull requests or merges.
- Log all deploy steps aggressively with clear success, failure, and rollback messages.
- Track deploy version/statuses in config or local state to assist rollback on failure.

**Key Deliverables:**

- CLI deployment workflow with dry-run option and progress logs.
- Example GitHub Actions YAML with step-by-step code checkout, build, test, and deploy.
- Robust error cleanup and failure recovery strategies logged to developers.
- Config support for multiple Shopify stores or themes for multi-store deployment.

————————

**Cross-Phase Principles**

- **No Black Boxes:** Every CLI action (init, build, dev, deploy) emits clear, structured logs using pino-pretty, showing current operations, next steps, and potential issues in real-time.
- **Full Configurability:** User controls all environment inputs, paths, API credentials, and CLI options via config files expandable with CLI commands.
- **DX Focus:** CLI UX prioritizes fast feedback, rich logging, and actionable errors to empower developers at every step.
- **Modular & Extensible:** The system supports adding custom JSX transform rules or deploy targets through clean plugin or config APIs.

————————

This phased approach ensures incremental, fully transparent development. Developers always understand what the CLI is doing under the hood, how to customize it for their Shopify environment, and receive live feedback during theme development cycles.