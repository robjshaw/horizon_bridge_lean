# Part 3: Getting Started - Your First Horizon Bridge Project

*From zero to running development server in 5 minutes*

---

![Terminal showing Horizon Bridge commands and development server starting](https://via.placeholder.com/800x400/059669/ffffff?text=hzb+dev+→+Development+Server+Running)

Ready to experience modern Shopify theme development? Let's get you up and running with Horizon Bridge in just 5 minutes. By the end of this guide, you'll have:

- ✅ Horizon Bridge installed and configured
- ✅ A new theme project with sample components
- ✅ Development server running with hot reload
- ✅ Your first component compiled to Liquid

**Let's dive in!**

## Prerequisites

Before we start, make sure you have:

### Required
- **Node.js 18+** - [Download here](https://nodejs.org/)
- **A Shopify development store** - [Create one free](https://shopify.dev/docs/apps/tools/development-stores)
- **Basic React/JSX knowledge** - Familiarity with components and props

### Helpful (but not required)
- **Git** for version control
- **VS Code** with React extensions for better experience
- **Shopify CLI** for advanced deployment features

Let's verify your Node.js version:

```bash
node --version
# Should show v18.0.0 or higher
```

## Step 1: Install Horizon Bridge

Install the Horizon Bridge CLI globally:

```bash
npm install -g horizon-bridge-lean
```

Verify the installation:

```bash
hzb --version
# Should show: horizon-bridge-lean/0.1.0
```

**Troubleshooting:**
- If you get permission errors, try `sudo npm install -g horizon-bridge-lean`
- On Windows, you may need to run as Administrator
- If `hzb` command not found, restart your terminal

## Step 2: Create Your First Project

Initialize a new Horizon Bridge project:

```bash
hzb init my-first-theme
cd my-first-theme
```

**What just happened?**

The `hzb init` command created a complete theme project with:

```
my-first-theme/
├── src/
│   ├── components/          # Reusable JSX components
│   │   └── ProductCard.jsx
│   ├── sections/            # Shopify sections as JSX
│   │   └── hero.jsx
│   └── layout/              # Theme layout files
├── assets/                  # CSS, JS, images
│   ├── css/
│   │   └── theme.css
│   ├── js/
│   └── images/
├── horizon.config.js        # Configuration file
├── package.json            # Node.js dependencies
└── README.md               # Project documentation
```

Let's explore the generated files:

```bash
# Look at the project structure
ls -la

# Check out a sample component
cat src/components/ProductCard.jsx
```

You'll see a familiar JSX component:

```jsx
import React from 'react';

const ProductCard = ({ 
  product, 
  showPrice = true, 
  imageSize = "300x300" 
}) => {
  return (
    <div className="product-card">
      <div className="product-image">
        <img 
          src={product.featuredImage} 
          alt={product.title}
        />
      </div>
      <div className="product-info">
        <h3 className="product-title">{product.title}</h3>
        {showPrice && (
          <div className="product-price">
            <span className="price">${product.price}</span>
          </div>
        )}
        <button className="add-to-cart-btn">
          Add to Cart
        </button>
      </div>
    </div>
  );
};

export default ProductCard;

// Shopify schema for theme customization
export const schema = {
  name: "Product Card",
  category: "snippet",
  settings: [
    {
      id: "showPrice",
      type: "checkbox",
      label: "Show Price",
      default: true
    },
    {
      id: "imageSize",
      type: "select",
      label: "Image Size",
      options: [
        { value: "200x200", label: "Small" },
        { value: "300x300", label: "Medium" },
        { value: "400x400", label: "Large" }
      ],
      default: "300x300"
    }
  ]
};
```

**This looks like regular React, because it is!** Horizon Bridge will transform this into Shopify-compatible Liquid templates.

## Step 3: Configure Your Shopify Connection

Configure Horizon Bridge to connect to your Shopify store:

```bash
hzb config --interactive
```

You'll be prompted for:

```
? Shopify store URL: your-store.myshopify.com
? Shopify access token: shpat_xxxxxxxxxxxxx
? Theme ID (optional): [leave blank for now]
? Development port: 3000
? Enable hot reload: Yes
? Open browser automatically: Yes
```

**Getting your Shopify credentials:**

1. **Store URL**: Your development store URL (e.g., `my-dev-store.myshopify.com`)

2. **Access Token**: Create a private app in your Shopify admin:
   - Go to Apps → App and sales channel settings → Develop apps
   - Create private app
   - Enable "Theme templates and theme assets" scope
   - Copy the access token

3. **Theme ID**: (Optional) The specific theme to deploy to. Leave blank to use the main development theme.

**Don't have a Shopify store yet?** No problem! You can skip this step for now and just explore the development experience locally.

## Step 4: Start the Development Server

Now for the magic moment—start the development server:

```bash
hzb dev
```

You should see output like this:

```
🌉 Starting Horizon Bridge development server...
✅ Configuration loaded
🔍 Analyzing project components...
📦 Found 3 component files
✅ File watcher ready and watching for changes
🚀 Development server started at http://localhost:3000

  Local:   http://localhost:3000
  Source:  /Users/you/my-first-theme/src
  Output:  /Users/you/my-first-theme/dist

  Hot reload is enabled. Edit your JSX components and see changes instantly.
  Press Ctrl+C to stop the server.
```

**🎉 Congratulations!** Your development server is running.

The browser should automatically open to `http://localhost:3000`, where you'll see:
- A development preview page
- Real-time compilation status
- WebSocket connection indicator
- Console for debugging

## Step 5: See Hot Reload in Action

Now let's experience the magic of hot reload. Keep the browser open and edit a component:

```bash
# Open your favorite editor
code src/components/ProductCard.jsx

# Or use any editor you prefer
vim src/components/ProductCard.jsx
```

Make a simple change to the ProductCard component:

```jsx
// Change this line:
<h3 className="product-title">{product.title}</h3>

// To this:
<h3 className="product-title">🛍️ {product.title}</h3>
```

**Save the file** and watch your browser:

1. ⚡ **Instant compilation** - File change detected immediately
2. 🔄 **Automatic recompilation** - JSX transforms to Liquid
3. 🌐 **Browser refresh** - Page updates automatically
4. ✨ **See your changes** - The emoji appears instantly

**No manual refresh. No waiting. No uploading. Just instant feedback.**

Try a few more changes:
- Modify the CSS classes
- Add new JSX elements
- Change the component logic
- Update the schema settings

Each change appears in the browser within 1 second!

## Step 6: Explore the Generated Output

While the dev server is running, Horizon Bridge generates Shopify-compatible files. Let's see what was created:

```bash
# In a new terminal window (keep dev server running)
cd my-first-theme

# Look at the generated theme structure
find dist -name "*.liquid" -o -name "*.json" | head -10
```

You'll see generated files like:

```
dist/
├── config/
│   └── settings_schema.json    # Theme configuration
├── sections/
│   └── hero-section.liquid     # Your hero component
├── snippets/
│   └── product-card.liquid     # Your product card component
├── templates/
│   ├── index.liquid            # Main template
│   └── product.liquid          # Product template
└── assets/
    └── css/
        └── theme.css           # Your styles
```

Let's examine the generated Liquid from your JSX component:

```bash
cat dist/snippets/product-card.liquid
```

You'll see that your JSX:

```jsx
<div className="product-card">
  <h3 className="product-title">🛍️ {product.title}</h3>
  {showPrice && (
    <span className="price">${product.price}</span>
  )}
</div>
```

Became Shopify Liquid:

```liquid
<div class="product-card">
  <h3 class="product-title">🛍️ {{ product.title }}</h3>
  {% if section.settings.showPrice %}
    <span class="price">${{ product.price }}</span>
  {% endif %}
</div>

{% schema %}
{
  "name": "Product Card",
  "settings": [
    {
      "id": "showPrice",
      "type": "checkbox",
      "label": "Show Price",
      "default": true
    }
  ]
}
{% endschema %}
```

**Perfect Shopify compatibility** with proper variable references and schema generation!

## Step 7: Build for Production

When you're ready to deploy, build the complete theme:

```bash
# Stop the dev server (Ctrl+C) then build
hzb build --verbose
```

You'll see detailed output:

```
🔨 Building Shopify theme...
🔍 Analyzing project components...
📦 Found 3 component files
✅ Successfully parsed 3 components
🔄 Compiling components...
✅ Generated hero-section.liquid
✅ Generated product-card.liquid
📁 Processing assets...
✅ Assets copied to dist/assets/
🎯 Theme structure created
✅ Build completed successfully!

📊 Build Summary:
  Components processed: 3
  Liquid templates: 3
  Assets copied: 12
  Output directory: dist/

Next steps:
  hzb deploy   # Deploy to Shopify
  hzb dev      # Start development server
```

The `dist/` folder now contains a complete, production-ready Shopify theme!

## Step 8: Understanding Your Project Structure

Let's explore what you've created:

### Source Files (`src/`)

This is where you write your code:

```jsx
// src/components/ProductCard.jsx - Reusable components
const ProductCard = ({ product }) => (
  <div className="product-card">
    {/* Your JSX code */}
  </div>
);

// src/sections/hero.jsx - Shopify sections  
const HeroSection = ({ title, subtitle }) => (
  <section className="hero">
    {/* Section content */}
  </section>
);
```

### Configuration (`horizon.config.js`)

Controls how Horizon Bridge builds your theme:

```javascript
module.exports = {
  shopify: {
    store: "your-store.myshopify.com",
    accessToken: "shpat_xxxxx",
    // themeId: "123456789"  // Optional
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
  }
};
```

### Generated Output (`dist/`)

Production-ready Shopify theme files:

- **Liquid templates** (`.liquid`) - Your JSX components transformed
- **JSON schemas** (embedded in `.liquid` files) - Theme customization
- **Assets** (`assets/`) - CSS, JS, images copied from source
- **Configuration** (`config/`) - Theme settings and metadata

## Common Getting Started Issues

### Issue 1: Node.js Version Too Old

**Error:** `SyntaxError: Unexpected token '?'`

**Solution:** Upgrade to Node.js 18+:
```bash
# Check version
node --version

# If < 18, upgrade Node.js
# Visit https://nodejs.org/ for installer
```

### Issue 2: Permission Errors

**Error:** `EACCES: permission denied`

**Solution:** Use appropriate permissions:
```bash
# On macOS/Linux
sudo npm install -g horizon-bridge-lean

# On Windows (run as Administrator)
npm install -g horizon-bridge-lean
```

### Issue 3: Port Already in Use

**Error:** `Port 3000 is already in use`

**Solution:** Use a different port:
```bash
hzb dev --port 3001
```

### Issue 4: Shopify Connection Issues

**Error:** `Shopify CLI not found` or `Authentication failed`

**Solution:** This is normal if you don't have Shopify CLI installed or configured. You can still:
- Use the development server locally
- Build themes for manual upload
- Set up Shopify CLI later for deployment

## Next Steps: Where to Go From Here

🎉 **Congratulations!** You now have:
- ✅ A working Horizon Bridge development environment
- ✅ Hot reload development server
- ✅ Your first JSX component compiling to Liquid
- ✅ A complete understanding of the project structure

### Immediate Next Steps

1. **Experiment with components** - Modify the existing components and see how they transform
2. **Add new components** - Create your own JSX components in `src/components/`
3. **Customize styling** - Edit `assets/css/theme.css` to match your design
4. **Explore the schema** - Modify component schemas to add theme customization options

### Learn More

- **[Part 4: Building Your First Component](04-first-component.md)** - Deep dive into component creation
- **[Part 5: Hot Reload Workflow](05-hot-reload-workflow.md)** - Master the development experience
- **[Manual Testing Guide](../MANUAL_TESTING_GUIDE.md)** - Comprehensive testing instructions

### Get Help

Having issues? The community is here to help:

- **[GitHub Issues](https://github.com/horizon-bridge/lean/issues)** - Report bugs and request features
- **[GitHub Discussions](https://github.com/horizon-bridge/lean/discussions)** - Ask questions and share projects
- **[Discord Community](https://discord.gg/horizon-bridge)** - Real-time chat and support

## What You've Accomplished

In just 5 minutes, you've:

1. **Installed modern tooling** for Shopify development
2. **Created a component-driven theme project** with familiar React patterns  
3. **Experienced hot reload** for instant feedback
4. **Seen JSX transform** into production-ready Liquid templates
5. **Built a complete theme** ready for deployment

**This is just the beginning.** You now have the foundation to build complex, maintainable Shopify themes using modern development practices.

---

## Ready to Build Your First Custom Component?

Now that you have Horizon Bridge running, let's dive deeper into component creation. You'll learn how to:

- Build complex, reusable components
- Handle Shopify object integration
- Create dynamic schemas for theme customization
- Implement advanced React patterns that work with Shopify

👉 **[Continue to Part 4: Building Your First Component](04-first-component.md)**

---

## Share Your Success!

Just got Horizon Bridge running? We'd love to hear about it!

- **Tweet your experience** with [@HorizonBridge](https://twitter.com/horizonbridge)
- **Share in our Discord** at [discord.gg/horizon-bridge](https://discord.gg/horizon-bridge)
- **Star the project** on [GitHub](https://github.com/horizon-bridge/lean) if you found this helpful

Your feedback helps us improve the getting started experience for everyone!

---

*Previous: [Part 2: The Solution](02-the-solution.md) | Next: [Part 4: Building Your First Component](04-first-component.md)*