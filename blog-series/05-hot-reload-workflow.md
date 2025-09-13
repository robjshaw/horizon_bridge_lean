# Part 5: Hot Reload and Development Workflow

*Master the development experience with instant feedback loops*

---

![Split screen showing code editor and browser with instant updates](https://via.placeholder.com/800x400/f59e0b/ffffff?text=Code+Edit+→+Instant+Browser+Update)

Hot reload is where Horizon Bridge truly shines. In this part, you'll master the development workflow that makes building Shopify themes feel as smooth as modern React development.

You'll learn how to:
- Optimize your hot reload setup for maximum efficiency
- Debug components effectively during development
- Handle complex compilation scenarios
- Set up advanced development workflows
- Troubleshoot common development issues
- Create the perfect development environment

**Let's unlock the full power of instant feedback development!**

## Understanding Hot Reload Architecture

Before diving into workflows, let's understand how Horizon Bridge achieves sub-second hot reload:

### The Hot Reload Pipeline

```
File Change → File Watcher → AST Parse → Liquid Generate → Browser Update
     ↓            ↓             ↓            ↓             ↓
  < 50ms       < 100ms       < 200ms      < 150ms       < 200ms
                                                    
Total: ~700ms from save to browser update
```

### What Happens During Hot Reload

1. **File System Monitoring**: Chokidar watches your `src/` directory
2. **Change Detection**: Debounced file change events (300ms default)
3. **Smart Compilation**: Only recompiles affected components
4. **Template Generation**: JSX → Liquid transformation
5. **WebSocket Notification**: Sends update to browser clients
6. **Selective Refresh**: Updates only what changed (when possible)

## Setting Up the Perfect Development Environment

### 1. Optimal Editor Configuration

For the best experience, configure your editor properly:

**VS Code Settings** (`.vscode/settings.json`):
```json
{
  "emmet.includeLanguages": {
    "javascript": "javascriptreact"
  },
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "files.associations": {
    "*.liquid": "liquid"
  },
  "editor.quickSuggestions": {
    "strings": true
  }
}
```

**Recommended Extensions**:
- ES7+ React/Redux/React-Native snippets
- Auto Rename Tag
- Bracket Pair Colorizer
- Shopify Liquid (for viewing generated files)
- GitLens (for version control)

### 2. Advanced Development Server Configuration

Create a more sophisticated development setup by modifying your `horizon.config.js`:

```javascript
module.exports = {
  shopify: {
    store: process.env.SHOPIFY_STORE_URL,
    accessToken: process.env.SHOPIFY_ACCESS_TOKEN,
    themeId: process.env.SHOPIFY_THEME_ID
  },
  build: {
    srcDir: "src",
    outputDir: "dist",
    assetsDir: "assets"
  },
  dev: {
    port: process.env.DEV_PORT || 3000,
    host: "0.0.0.0", // Allow external access
    hotReload: true,
    openBrowser: process.env.NODE_ENV !== "test",
    debounceMs: 200, // Faster debouncing
    
    // Advanced options
    watchOptions: {
      ignored: ['**/node_modules/**', '**/.git/**', '**/dist/**'],
      persistent: true,
      ignoreInitial: false
    },
    
    // Proxy API calls to Shopify during development
    proxy: {
      "/api": {
        target: `https://${process.env.SHOPIFY_STORE_URL}`,
        changeOrigin: true,
        secure: true
      }
    }
  }
};
```

### 3. Environment Variables Setup

Create a `.env` file for different environments:

```bash
# .env.development
SHOPIFY_STORE_URL=your-dev-store.myshopify.com
SHOPIFY_ACCESS_TOKEN=shpat_dev_token_here
SHOPIFY_THEME_ID=dev_theme_id
DEV_PORT=3000
NODE_ENV=development

# .env.staging  
SHOPIFY_STORE_URL=your-staging-store.myshopify.com
SHOPIFY_ACCESS_TOKEN=shpat_staging_token_here
SHOPIFY_THEME_ID=staging_theme_id
DEV_PORT=3001
NODE_ENV=staging
```

Load environment variables in your development workflow:

```bash
# Install dotenv-cli for environment management
npm install -g dotenv-cli

# Start with specific environment
dotenv -e .env.development -- hzb dev
dotenv -e .env.staging -- hzb dev --port 3001
```

## Mastering the Hot Reload Workflow

### 1. The Optimal Development Loop

Here's the most efficient development workflow:

```bash
# Terminal 1: Start development server
hzb dev --verbose

# Terminal 2: Keep available for builds and testing
# (We'll use this for occasional full builds)
```

**Key Workflow Principles**:
- **Keep the dev server running** - Don't restart unless necessary
- **Make small, incremental changes** - Better for debugging
- **Use browser DevTools** alongside hot reload
- **Test on multiple screen sizes** during development

### 2. Component Development Workflow

When building components, follow this pattern:

**Step 1: Create Component Structure**
```jsx
// Start with minimal structure
const NewComponent = (props) => {
  return (
    <div className="new-component">
      <h2>Component Placeholder</h2>
    </div>
  );
};

export default NewComponent;
```

**Step 2: Add Props and Schema**
```jsx
// Add props gradually and watch browser update
const NewComponent = ({ 
  title = "Default Title",
  showDescription = true 
}) => {
  return (
    <div className="new-component">
      <h2>{title}</h2>
      {showDescription && <p>Description goes here</p>}
    </div>
  );
};

// Add schema incrementally
export const schema = {
  name: "New Component",
  category: "section",
  settings: [
    {
      id: "title",
      type: "text", 
      label: "Title",
      default: "Default Title"
    }
  ]
};
```

**Step 3: Iterate with Immediate Feedback**
- Add one feature at a time
- Save and see immediate results
- Fix issues as they appear
- Build complexity gradually

### 3. Debugging During Hot Reload

#### Browser Console Integration

The development server provides rich debugging information:

```javascript
// Available in browser console during development
window.HorizonBridge = {
  // Current component compilation status
  compilationStatus: "success", // or "error" 
  
  // Last compilation details
  lastCompilation: {
    timestamp: "2024-01-15T10:30:00Z",
    components: ["ProductCard", "HeroSection"],
    duration: "450ms"
  },
  
  // Reload the current page
  reload: () => window.location.reload(),
  
  // Check WebSocket connection
  connection: "connected" // or "disconnected"
};

// Check compilation status
console.log(window.HorizonBridge.compilationStatus);
```

#### Real-Time Error Display

When compilation fails, you'll see detailed errors:

```jsx
// This JSX with an error...
const BrokenComponent = () => {
  return (
    <div>
      <h2>{title</h2> {/* Missing closing brace */}
    </div>
  );
};
```

**Results in immediate browser feedback:**
```
🚨 Compilation Error in BrokenComponent.jsx

SyntaxError: Unexpected token, expected "}" (line 4)
  2 |   return (
  3 |     <div>
> 4 |       <h2>{title</h2>
    |                 ^
  5 |     </div>
  6 |   );
```

#### Advanced Debugging Techniques

**1. Console Logging in Components**:
```jsx
const ProductCard = ({ product }) => {
  // This will appear in browser console during development
  console.log('ProductCard rendering with:', product);
  
  return (
    <div className="product-card">
      {/* Component JSX */}
    </div>
  );
};
```

**2. Conditional Development Features**:
```jsx
const isDevelopment = process.env.NODE_ENV === 'development';

const ProductCard = ({ product }) => {
  return (
    <div className="product-card">
      {/* Normal component content */}
      
      {isDevelopment && (
        <div className="debug-info" style={{ 
          position: 'absolute', 
          top: 0, 
          right: 0, 
          background: 'red', 
          color: 'white', 
          fontSize: '10px', 
          padding: '2px' 
        }}>
          ID: {product?.id}
        </div>
      )}
    </div>
  );
};
```

**3. Component State Visualization**:
```jsx
const ComplexComponent = ({ products = [] }) => {
  const availableProducts = products.filter(p => p.available);
  const saleProducts = products.filter(p => p.compareAtPrice > p.price);
  
  return (
    <div className="complex-component">
      {process.env.NODE_ENV === 'development' && (
        <div className="dev-stats" style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          background: '#333',
          color: 'white',
          padding: '10px',
          borderRadius: '5px',
          fontSize: '12px'
        }}>
          Total: {products.length} | 
          Available: {availableProducts.length} | 
          On Sale: {saleProducts.length}
        </div>
      )}
      
      {/* Regular component content */}
    </div>
  );
};
```

## Advanced Hot Reload Patterns

### 1. Multi-File Component Development

When working with complex components spread across multiple files:

```bash
src/
├── components/
│   ├── ProductCard/
│   │   ├── ProductCard.jsx        # Main component
│   │   ├── ProductImage.jsx       # Sub-component
│   │   ├── ProductInfo.jsx        # Sub-component
│   │   ├── ProductActions.jsx     # Sub-component
│   │   └── index.js              # Barrel export
```

**Hot reload handles this automatically** - change any file and see updates instantly:

```jsx
// components/ProductCard/ProductCard.jsx
import ProductImage from './ProductImage';
import ProductInfo from './ProductInfo';
import ProductActions from './ProductActions';

const ProductCard = ({ product }) => (
  <div className="product-card">
    <ProductImage product={product} />
    <ProductInfo product={product} />
    <ProductActions product={product} />
  </div>
);

// components/ProductCard/index.js
export { default } from './ProductCard';
```

### 2. CSS Hot Reload

CSS changes also trigger hot reload:

```bash
# Edit any CSS file
echo ".product-card { border: 2px solid red; }" >> assets/css/theme.css

# Browser updates immediately with new styles
```

**Advanced CSS Development**:
```css
/* Use CSS custom properties for easy theme switching */
:root {
  --primary-color: #007bff;
  --secondary-color: #6c757d;
  --border-radius: 8px;
}

.product-card {
  border: 1px solid var(--secondary-color);
  border-radius: var(--border-radius);
  transition: all 0.3s ease;
}

/* Change custom properties and see instant updates */
:root {
  --primary-color: #28a745; /* Changes all primary colored elements */
}
```

### 3. Asset Hot Reload

Images and other assets also support hot reload:

```bash
# Add new images to assets/images/
# Reference in JSX and see immediate updates

const HeroSection = ({ backgroundImage = "/assets/images/hero-bg.jpg" }) => (
  <section 
    className="hero"
    style={{ backgroundImage: `url(${backgroundImage})` }}
  >
    {/* Hero content */}
  </section>
);
```

## Performance Optimization for Development

### 1. Faster Compilation

**Optimize your component structure** for faster compilation:

```jsx
// ✅ Good: Simple, flat component structure
const ProductCard = ({ product }) => (
  <div className="product-card">
    <img src={product.image} alt={product.title} />
    <h3>{product.title}</h3>
    <span>${product.price}</span>
  </div>
);

// ❌ Slower: Deeply nested with complex logic
const ProductCard = ({ product }) => {
  const processedProduct = useMemo(() => {
    // Complex processing that slows compilation
    return heavyProcessing(product);
  }, [product]);
  
  return (
    <div>
      {/* Deeply nested JSX structure */}
    </div>
  );
};
```

**Use simpler patterns during development**, optimize later:

```jsx
// Development version - simple and fast
const ProductCard = ({ product }) => (
  <div className="product-card">
    <img src={product.image} alt={product.title} />
    <h3>{product.title}</h3>
    <span>${product.price}</span>
    <button>Add to Cart</button>
  </div>
);

// Production version - add complexity after basic structure works
const ProductCard = ({ product, variant, showQuickView }) => {
  const isOnSale = product.compareAtPrice > product.price;
  const cardClasses = `product-card variant-${variant} ${isOnSale ? 'on-sale' : ''}`;
  
  return (
    <div className={cardClasses}>
      {/* More complex structure */}
    </div>
  );
};
```

### 2. Selective File Watching

**Configure file watching** to ignore unnecessary files:

```javascript
// horizon.config.js
module.exports = {
  dev: {
    watchOptions: {
      // Only watch these extensions
      extensions: ['.jsx', '.js', '.tsx', '.ts', '.css', '.scss'],
      
      // Ignore these patterns
      ignored: [
        '**/node_modules/**',
        '**/.git/**',
        '**/dist/**',
        '**/*.log',
        '**/.DS_Store',
        '**/coverage/**'
      ],
      
      // Reduce CPU usage
      usePolling: false,
      interval: 1000
    }
  }
};
```

### 3. Memory Management

For long development sessions:

```bash
# Monitor memory usage
node --expose-gc dist/cli/index.js dev --verbose

# Force garbage collection if needed (development only)
# Add to your component temporarily:
if (process.env.NODE_ENV === 'development') {
  // Force GC every 100 renders (remove for production)
  if (window.renderCount++ % 100 === 0 && global.gc) {
    global.gc();
  }
}
```

## Team Development Workflows

### 1. Multiple Developer Setup

**Port Management** for team development:

```bash
# Developer 1
hzb dev --port 3000

# Developer 2  
hzb dev --port 3001

# Developer 3
hzb dev --port 3002
```

**Shared Configuration**:
```javascript
// team.config.js - shared team settings
const baseConfig = {
  build: {
    srcDir: "src",
    outputDir: "dist"
  },
  dev: {
    hotReload: true,
    openBrowser: false, // Don't auto-open for team
    debounceMs: 300
  }
};

// Individual developer overrides
const devConfig = {
  ...baseConfig,
  dev: {
    ...baseConfig.dev,
    port: process.env.DEV_PORT || 3000
  }
};

module.exports = devConfig;
```

### 2. Component Library Development

**Shared Component Workflow**:

```bash
# Project structure for teams
src/
├── shared/           # Shared components across team
│   ├── ProductCard/
│   ├── Button/
│   └── Layout/
├── features/         # Feature-specific components
│   ├── checkout/
│   ├── cart/
│   └── product/
└── pages/           # Page-level sections
    ├── homepage/
    └── product/
```

**Development workflow**:
```bash
# Work on shared components
hzb dev --src src/shared --port 3000

# Work on features  
hzb dev --src src/features --port 3001

# Full theme development
hzb dev --port 3002
```

## Troubleshooting Common Issues

### 1. Hot Reload Not Working

**Symptoms**: Changes don't appear in browser, no WebSocket connection

**Solutions**:
```bash
# Check if dev server is running
curl http://localhost:3000/api/health

# Check WebSocket connection in browser console
const ws = new WebSocket('ws://localhost:3000');
ws.onopen = () => console.log('Connected');
ws.onerror = (error) => console.log('Error:', error);

# Restart with verbose logging
hzb dev --verbose
```

**Common causes**:
- Firewall blocking WebSocket connections
- Port already in use
- File permissions on Windows
- Browser cache issues

### 2. Compilation Errors

**Symptoms**: "Compilation failed" with cryptic errors

**Debug steps**:
```bash
# Run build manually to see full error
hzb build --verbose

# Check specific component compilation
# Temporarily comment out problematic components

# Validate JSX syntax
npx babel src/components/YourComponent.jsx --presets=@babel/preset-react
```

**Common JSX errors**:
```jsx
// ❌ Missing key prop in lists
{products.map(product => <ProductCard product={product} />)}

// ✅ Fixed with key
{products.map(product => <ProductCard key={product.id} product={product} />)}

// ❌ Incorrect closing tags
<div className="wrapper">
  <span>Content</div>
</span>

// ✅ Fixed tags
<div className="wrapper">
  <span>Content</span>
</div>
```

### 3. Slow Compilation

**Symptoms**: Hot reload takes > 2 seconds

**Optimization steps**:
```bash
# Reduce debounce time (but may cause more frequent builds)
hzb dev --debounce 100

# Check for large files
find src -name "*.jsx" -exec wc -l {} + | sort -rn | head -10

# Profile compilation
time hzb build --verbose
```

**Component optimization**:
```jsx
// ❌ Complex component slowing compilation
const HeavyComponent = () => {
  const heavyComputation = () => {
    // Expensive operations in render
    return products.map(p => ({
      ...p,
      processed: heavyFunction(p)
    }));
  };
  
  return <div>{/* Complex JSX */}</div>;
};

// ✅ Simplified for development
const HeavyComponent = () => (
  <div className="heavy-component">
    {/* Simplified structure for faster compilation */}
    <h2>Heavy Component (simplified for dev)</h2>
  </div>
);
```

### 4. Browser Caching Issues

**Symptoms**: Old content showing despite hot reload

**Solutions**:
```bash
# Hard refresh in browser
# Chrome/Firefox: Ctrl+Shift+R (Cmd+Shift+R on Mac)

# Clear browser cache
# Or open incognito/private window

# Disable browser cache in DevTools
# Network tab → Disable cache (while DevTools open)
```

**Prevent caching issues**:
```javascript
// Add cache busting during development
const isDev = process.env.NODE_ENV === 'development';

const AssetImage = ({ src, alt }) => (
  <img 
    src={isDev ? `${src}?t=${Date.now()}` : src}
    alt={alt}
  />
);
```

## Advanced Development Features

### 1. Component Storybook Integration

Create a component preview system:

```jsx
// src/stories/ProductCard.stories.jsx
const mockProduct = {
  id: '1',
  title: 'Sample Product',
  price: 29.99,
  compareAtPrice: 39.99,
  image: '/assets/images/sample-product.jpg',
  available: true
};

export const stories = [
  {
    name: 'Default',
    props: { product: mockProduct }
  },
  {
    name: 'On Sale',
    props: { 
      product: { ...mockProduct, compareAtPrice: 49.99 }
    }
  },
  {
    name: 'Sold Out',
    props: { 
      product: { ...mockProduct, available: false }
    }
  }
];
```

### 2. Live Design System

Create a live style guide:

```jsx
// src/styleguide/DesignSystem.jsx
const DesignSystem = () => (
  <div className="design-system">
    <h1>Design System</h1>
    
    <section>
      <h2>Colors</h2>
      <div className="color-swatches">
        <div className="swatch primary">Primary</div>
        <div className="swatch secondary">Secondary</div>
        <div className="swatch success">Success</div>
      </div>
    </section>
    
    <section>
      <h2>Typography</h2>
      <h1>Heading 1</h1>
      <h2>Heading 2</h2>
      <p>Body text</p>
    </section>
    
    <section>
      <h2>Components</h2>
      <ProductCard product={sampleProduct} />
      <Button variant="primary">Primary Button</Button>
      <Button variant="secondary">Secondary Button</Button>
    </section>
  </div>
);
```

### 3. Development Overlays

Add helpful development information:

```jsx
const DevOverlay = () => {
  if (process.env.NODE_ENV !== 'development') return null;
  
  return (
    <div className="dev-overlay" style={{
      position: 'fixed',
      top: 0,
      right: 0,
      background: 'rgba(0,0,0,0.8)',
      color: 'white',
      padding: '10px',
      fontSize: '12px',
      zIndex: 9999
    }}>
      <div>🔥 Hot Reload Active</div>
      <div>📱 Screen: {window.innerWidth}x{window.innerHeight}</div>
      <div>⏱️ Last Update: {new Date().toLocaleTimeString()}</div>
    </div>
  );
};

// Add to your main layout component
const Layout = ({ children }) => (
  <div className="layout">
    {children}
    <DevOverlay />
  </div>
);
```

## What You've Mastered

🎉 **Congratulations!** You now have complete mastery over the hot reload development experience:

- ✅ **Optimized development environment** with perfect editor setup
- ✅ **Advanced hot reload patterns** for complex component development  
- ✅ **Professional debugging techniques** with real-time error handling
- ✅ **Performance optimization** for lightning-fast compilation
- ✅ **Team collaboration workflows** for multiple developers
- ✅ **Troubleshooting expertise** for any development issue
- ✅ **Advanced development features** like component stories and design systems

### Your Development Superpowers

You can now:
- **Build components 10x faster** with instant feedback
- **Debug issues immediately** as they occur
- **Collaborate seamlessly** with team members
- **Optimize performance** during development
- **Handle any development challenge** with confidence

The hot reload workflow is now your competitive advantage for building Shopify themes at unprecedented speed.

---

## Ready for Production Deployment?

Now that you've mastered development, let's tackle production deployment. You'll learn how to:

- Deploy themes safely with automatic backups
- Set up multi-environment deployment pipelines
- Integrate with GitHub Actions for automated CI/CD
- Handle rollbacks and emergency fixes
- Create bulletproof production workflows

👉 **[Continue to Part 6: Deployment and CI/CD](06-deployment-cicd.md)**

---

## Share Your Development Setup!

Have you created an amazing development workflow with Horizon Bridge? Show it off!

- **Share your setup** on Twitter with [@HorizonBridge](https://twitter.com/horizonbridge)  
- **Post tips** in our [Discord community](https://discord.gg/horizon-bridge)
- **Contribute workflow improvements** on [GitHub](https://github.com/horizon-bridge/lean)

Your development optimizations help the entire community build faster!

---

*Previous: [Part 4: Building Your First Component](04-first-component.md) | Next: [Part 6: Deployment and CI/CD](06-deployment-cicd.md)*