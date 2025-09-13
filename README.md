# Horizon Bridge Lean

A CLI tool for building Shopify Horizon themes using JSX/React-style components instead of traditional Liquid templates.

## 🚀 Features

- **JSX Component Authoring**: Write reusable theme components in familiar JSX syntax
- **Automated Build Pipeline**: Transform JSX to Shopify-compatible Liquid + JSON schema
- **Hot Reload Development**: Live preview with instant file watching and browser refresh
- **One-Command Deploy**: Seamless integration with Shopify CLI for deployment
- **GitHub Actions Integration**: Complete CI/CD pipeline templates included
- **Multi-Environment Support**: Development, staging, and production deployments
- **Automatic Theme Backups**: Safe deployment with backup and rollback capabilities
- **Modern Developer Experience**: TypeScript, structured logging, and comprehensive testing

## 📦 Installation

```bash
npm install -g horizon-bridge-lean
```

## 🏃 Quick Start

### 1. Initialize a new project
```bash
hzb init my-shopify-theme
cd my-shopify-theme
```

### 2. Configure your Shopify connection
```bash
hzb config --interactive
```

### 3. Start development
```bash
hzb dev
```

### 4. Build and deploy
```bash
hzb build
hzb deploy
```

## 📋 Commands

### `hzb init [project-name]`
Initialize a new Horizon Bridge project with sample components.

**Options:**
- `-t, --template <template>` - Project template (default: basic)
- `--skip-install` - Skip npm install
- `--skip-git` - Skip git initialization

**Example:**
```bash
hzb init my-theme --template ecommerce
```

### `hzb config`
Manage project configuration for Shopify integration.

**Options:**
- `-i, --interactive` - Interactive configuration setup
- `-s, --store <store>` - Set Shopify store URL
- `-t, --token <token>` - Set Shopify access token
- `--theme-id <id>` - Set Shopify theme ID
- `--list` - Show current configuration

**Example:**
```bash
hzb config --interactive
hzb config --store mystore.myshopify.com --token shpat_xxxxx
hzb config --list
```

### `hzb build`
Compile JSX components to Shopify Liquid templates and JSON schema.

**Options:**
- `-s, --src <dir>` - Source directory (default: src)
- `-o, --output <dir>` - Output directory (default: dist)
- `-v, --verbose` - Verbose logging

**Example:**
```bash
hzb build --verbose
hzb build --src components --output theme
```

### `hzb dev`
Start development server with file watching and hot reload.

**Options:**
- `-p, --port <port>` - Development server port (default: 3000)
- `-h, --host <host>` - Development server host (default: localhost)
- `--no-open` - Don't open browser automatically
- `-s, --src <dir>` - Source directory
- `-o, --output <dir>` - Output directory
- `-v, --verbose` - Verbose logging

**Example:**
```bash
hzb dev --port 3001 --verbose
hzb dev --no-open
```

### `hzb deploy`
Deploy compiled theme to Shopify store.

**Options:**
- `-t, --theme <theme>` - Theme ID or name
- `--store <store>` - Shopify store domain
- `-e, --environment <env>` - Environment (development, staging, production)
- `--no-backup` - Skip theme backup
- `-w, --watch` - Watch for changes and deploy automatically
- `--no-build` - Skip build step
- `-v, --verbose` - Verbose logging

**Example:**
```bash
hzb deploy --environment staging
hzb deploy --theme development --watch
hzb deploy --no-backup --environment production
```

## 🏗️ Project Structure

After initialization, your project will have this structure:

```
my-theme/
├── src/
│   ├── components/          # Reusable JSX components
│   │   └── ProductCard.jsx
│   ├── sections/            # Shopify sections as JSX
│   │   └── hero.jsx
│   └── layout/              # Theme layout files
├── assets/                  # CSS, JS, images
│   ├── css/
│   ├── js/
│   └── images/
├── horizon.config.js        # Configuration file
└── package.json
```

## ⚙️ Configuration

The `horizon.config.js` file controls all aspects of your project:

```javascript
module.exports = {
  shopify: {
    store: "mystore.myshopify.com",
    accessToken: "shpat_xxxxx",
    themeId: "123456789",          // Optional
    cliPath: "/custom/shopify"     // Optional
  },
  build: {
    srcDir: "src",
    outputDir: "dist",
    assetsDir: "assets"
  },
  dev: {
    port: 3000,
    hotReload: true,
    openBrowser: true
  },
  deploy: {
    backup: true,
    lint: true
  }
};
```

## 🧩 Component Example

Write components in familiar JSX syntax:

```jsx
import React from 'react';

export const ProductCard = ({ title, price, image }) => {
  return (
    <div className="product-card">
      <img src={image} alt={title} />
      <h3>{title}</h3>
      <p>${price}</p>
      <button>Add to Cart</button>
    </div>
  );
};

// Shopify schema for theme customization
export const schema = {
  name: 'Product Card',
  category: 'product',
  settings: [
    {
      id: 'title',
      type: 'text',
      label: 'Product Title',
      default: 'Sample Product'
    },
    {
      id: 'price',
      type: 'number',
      label: 'Price',
      default: 29.99
    }
  ]
};
```

## ✅ Development Status

- **Phase 1** ✅ CLI Foundation & Configuration
- **Phase 2** ✅ JSX Parsing & Compilation Pipeline
- **Phase 3** ✅ Development Server & Hot Reload
- **Phase 4** ✅ Deployment & CI/CD Integration

**All core features are now implemented and ready for production use!**

## 🔧 Requirements

- Node.js 18 or higher
- Shopify CLI (recommended for deployment)
- Shopify private app with theme access

## 📖 Documentation

- [Manual Testing Guide](MANUAL_TESTING_GUIDE.md) - Comprehensive testing instructions
- [Phase 3 & 4 Testing Report](PHASE_3_4_TESTING_REPORT.md) - Implementation and test results
- [GitHub Actions Templates](templates/github-actions/README.md) - CI/CD setup guide
- [Getting Started Guide](docs/getting-started.md) *(Coming Soon)*
- [Component Development](docs/components.md) *(Coming Soon)*
- [Configuration Reference](docs/configuration.md) *(Coming Soon)*

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🆘 Support

- [Issues](https://github.com/horizon-bridge/lean/issues)
- [Discussions](https://github.com/horizon-bridge/lean/discussions)
- [Documentation](https://horizon-bridge.dev)

---

**Horizon Bridge Lean** - Bringing modern React development to Shopify themes ⚡