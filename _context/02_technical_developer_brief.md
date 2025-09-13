# Technical Brief for Senior Node/React Developer

**Objectives**

- Develop a CLI using Node.js + TypeScript that scaffolds, builds, watches, and deploys Shopify Horizon themes from JSX component definitions.
- Design a minimal, framework-agnostic component schema (see above) for all dev-facing theme files.
- Integrate with Shopify CLI for dev server, preview, deploy, and error/linting[2][3].

————————

**Architecture**

- **CLI Tooling:**
    - Written in Node.js/TypeScript.
    - Commands: init (scaffold project), dev (watch/preview), build (compile JSX to Liquid/JSON), deploy (push to Shopify), lint (theme check).
- **JSX Parser/Compiler:**
    - Use Babel or @babel/parser to parse component files.
    - Custom mapping functions convert abstract schema + JSX markup into Horizon-formatted Liquid files and JSON schema (blocks, sections)[6].
- **File Watch/Hot Refresh:**
    - Use chokidar to watch JSX/component changes.
    - Trigger local build and call Shopify CLI for live preview; leverage theme-hot-reload or similar for instant updates[4].
- **Logging/Error Handling:**
    - Use winston or pino for clear, developer-centric logs on builds, errors, and deployment status.
- **GitHub Workflow:**
    - Provide sample YAML; on git push, runs build, lint, and deploy, surfacing errors via PR status checks.
- **Config/Extensibility:**
    - Support simple JSON/YAML config for project-level options.
    - Optional VS Code extension for developer productivity.

————————

**Deliverables**

☐	CLI scaffolder and command interface

☐	Abstract schema definition and validation logic

☐	JSX-to-Liquid compiler pipeline

☐	Dev server with hot refresh/logging

☐	Integration with Shopify CLI for preview/deploy/lint

☐	GitHub Actions templates for CI/CD

☐	Docs for usage, config, extension