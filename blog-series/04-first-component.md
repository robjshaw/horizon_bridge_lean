# Part 4: Building Your First Component

*Creating reusable JSX components with Shopify integration*

---

![Code editor showing JSX component being written with Shopify objects](https://via.placeholder.com/800x400/7c3aed/ffffff?text=Building+JSX+Components+for+Shopify)

Now that you have Horizon Bridge running, let's build something meaningful. In this part, you'll create a sophisticated product showcase component that demonstrates the full power of JSX-to-Liquid transformation.

By the end of this guide, you'll understand:
- How to structure components for Shopify compatibility
- Working with Shopify objects in JSX
- Creating dynamic schemas for theme customization
- Advanced patterns like conditional rendering and loops
- Component composition and reusability

**Let's build a real-world component together!**

## The Component We'll Build

We're going to create a **Product Showcase** section that:
- Displays products from any collection
- Supports multiple layout options (grid, carousel, list)
- Includes filtering and sorting
- Has rich customization options for store owners
- Demonstrates advanced Shopify integration

Here's what the final component will look like:

```jsx
const ProductShowcase = ({ 
  collection,
  title = "Featured Products",
  layout = "grid",
  productsToShow = 8,
  columns = 4,
  showPrices = true,
  showQuickView = true,
  sortBy = "manual"
}) => {
  // Component implementation...
};
```

## Step 1: Understanding Component Structure

First, let's understand how Horizon Bridge components are structured. Create a new file:

```bash
# Make sure you're in your project directory
cd my-first-theme

# Create the new component
touch src/sections/ProductShowcase.jsx
```

Every Horizon Bridge component has three parts:

### 1. The JSX Component
This is your familiar React component code:

```jsx
const ProductShowcase = (props) => {
  return (
    <div>
      {/* Your JSX here */}
    </div>
  );
};
```

### 2. The Component Export
This makes the component available to Horizon Bridge:

```jsx
export default ProductShowcase;
```

### 3. The Shopify Schema
This defines how store owners can customize the component:

```jsx
export const schema = {
  name: "Product Showcase",
  category: "section",
  settings: [
    // Customization options...
  ]
};
```

## Step 2: Basic Component Structure

Let's start with a basic structure. Open `src/sections/ProductShowcase.jsx` and add:

```jsx
import React from 'react';

const ProductShowcase = ({ 
  collection,
  title = "Featured Products",
  layout = "grid",
  productsToShow = 8
}) => {
  return (
    <section className="product-showcase">
      <div className="container">
        <h2 className="section-title">{title}</h2>
        <div className={`product-layout layout-${layout}`}>
          {/* We'll add products here */}
          <p>Products from {collection?.title} will appear here</p>
        </div>
      </div>
    </section>
  );
};

export default ProductShowcase;

export const schema = {
  name: "Product Showcase",
  category: "section",
  settings: [
    {
      id: "collection",
      type: "collection",
      label: "Collection"
    },
    {
      id: "title",
      type: "text",
      label: "Section Title",
      default: "Featured Products"
    },
    {
      id: "layout",
      type: "select",
      label: "Layout",
      options: [
        { value: "grid", label: "Grid" },
        { value: "carousel", label: "Carousel" },
        { value: "list", label: "List" }
      ],
      default: "grid"
    },
    {
      id: "productsToShow",
      type: "range",
      min: 4,
      max: 12,
      step: 1,
      label: "Products to Show",
      default: 8
    }
  ]
};
```

**Save the file** and check your development server. You should see:
1. File change detected
2. Compilation successful
3. New section generated in `dist/sections/`

Let's look at what was generated:

```bash
cat dist/sections/product-showcase.liquid
```

You'll see Horizon Bridge transformed your JSX into proper Liquid:

```liquid
<section class="product-showcase">
  <div class="container">
    <h2 class="section-title">{{ section.settings.title }}</h2>
    <div class="product-layout layout-{{ section.settings.layout }}">
      <p>Products from {{ section.settings.collection.title }} will appear here</p>
    </div>
  </div>
</section>

{% schema %}
{
  "name": "Product Showcase",
  "category": "section",
  "settings": [
    {
      "id": "collection",
      "type": "collection",
      "label": "Collection"
    },
    {
      "id": "title",
      "type": "text",
      "label": "Section Title",
      "default": "Featured Products"
    }
    // ... rest of schema
  ]
}
{% endschema %}
```

**Perfect!** Notice how:
- `{title}` became `{{ section.settings.title }}`
- `{collection?.title}` became `{{ section.settings.collection.title }}`
- CSS classes were preserved exactly
- The schema was automatically embedded

## Step 3: Working with Shopify Objects

Now let's add real product display. Shopify provides rich product objects we can work with in JSX.

### Understanding Shopify Product Objects

In Shopify Liquid, a product object looks like:
```liquid
{{ product.id }}
{{ product.title }}
{{ product.price }}
{{ product.featured_image }}
{{ product.available }}
```

In Horizon Bridge JSX, you reference the same properties:
```jsx
{product.id}
{product.title}
{product.price}
{product.featuredImage}  // Note: camelCase conversion
{product.available}
```

### Building a Product Card Component

First, let's create a reusable product card. Create `src/components/ProductCard.jsx`:

```jsx
import React from 'react';

const ProductCard = ({ 
  product, 
  showPrice = true,
  showQuickView = false,
  imageSize = "medium"
}) => {
  if (!product) return null;

  const isOnSale = product.compareAtPrice && product.compareAtPrice > product.price;
  const isOutOfStock = !product.available;

  // Image size mapping
  const imageSizes = {
    small: "250x250",
    medium: "350x350", 
    large: "500x500"
  };

  return (
    <div className={`product-card ${isOnSale ? 'on-sale' : ''} ${isOutOfStock ? 'sold-out' : ''}`}>
      <div className="product-image">
        <img 
          src={product.featuredImage}
          alt={product.title}
          data-size={imageSizes[imageSize]}
        />
        
        {/* Sale badge */}
        {isOnSale && (
          <span className="sale-badge">
            Sale
          </span>
        )}
        
        {/* Quick view button */}
        {showQuickView && !isOutOfStock && (
          <button 
            className="quick-view-btn"
            data-product-id={product.id}
          >
            Quick View
          </button>
        )}
      </div>
      
      <div className="product-info">
        <h3 className="product-title">
          <a href={`/products/${product.handle}`}>
            {product.title}
          </a>
        </h3>
        
        <div className="product-vendor">
          {product.vendor}
        </div>
        
        {showPrice && (
          <div className="product-price">
            {isOnSale ? (
              <>
                <span className="original-price">
                  ${product.compareAtPrice}
                </span>
                <span className="sale-price">
                  ${product.price}
                </span>
              </>
            ) : (
              <span className="regular-price">
                ${product.price}
              </span>
            )}
          </div>
        )}
        
        <div className="product-actions">
          {isOutOfStock ? (
            <button className="btn btn-sold-out" disabled>
              Sold Out
            </button>
          ) : (
            <button 
              className="btn btn-add-to-cart"
              data-product-id={product.id}
              data-variant-id={product.variants?.[0]?.id}
            >
              Add to Cart
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductCard;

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
      id: "showQuickView",
      type: "checkbox",
      label: "Show Quick View",
      default: false
    },
    {
      id: "imageSize",
      type: "select",
      label: "Image Size",
      options: [
        { value: "small", label: "Small (250px)" },
        { value: "medium", label: "Medium (350px)" },
        { value: "large", label: "Large (500px)" }
      ],
      default: "medium"
    }
  ]
};
```

**What's happening here?**

1. **Conditional Logic**: `isOnSale` and `isOutOfStock` variables create dynamic behavior
2. **Shopify Object Access**: We're accessing `product.price`, `product.title`, etc.
3. **Dynamic Classes**: CSS classes change based on product state
4. **Complex Conditionals**: Sale price display with fallback logic
5. **Data Attributes**: Setting up for JavaScript interactions

## Step 4: Adding Products to the Showcase

Now let's update our ProductShowcase to use the ProductCard component:

```jsx
import React from 'react';
import ProductCard from '../components/ProductCard';

const ProductShowcase = ({ 
  collection,
  title = "Featured Products",
  layout = "grid",
  productsToShow = 8,
  columns = 4,
  showPrices = true,
  showQuickView = true,
  sortBy = "manual"
}) => {
  // Get products from collection
  const products = collection?.products || [];
  
  // Apply sorting (simplified for demo)
  const sortedProducts = [...products];
  if (sortBy === "price-low-high") {
    sortedProducts.sort((a, b) => a.price - b.price);
  } else if (sortBy === "price-high-low") {
    sortedProducts.sort((a, b) => b.price - a.price);
  } else if (sortBy === "title") {
    sortedProducts.sort((a, b) => a.title.localeCompare(b.title));
  }
  
  // Limit products shown
  const displayProducts = sortedProducts.slice(0, productsToShow);
  
  // Grid styles
  const gridStyles = layout === 'grid' ? {
    display: 'grid',
    gridTemplateColumns: `repeat(${columns}, 1fr)`,
    gap: '2rem'
  } : {};

  return (
    <section className="product-showcase">
      <div className="container">
        {title && (
          <div className="section-header">
            <h2 className="section-title">{title}</h2>
            {collection?.description && (
              <p className="section-description">
                {collection.description}
              </p>
            )}
          </div>
        )}
        
        <div 
          className={`product-layout layout-${layout}`}
          style={gridStyles}
        >
          {displayProducts.length > 0 ? (
            displayProducts.map(product => (
              <ProductCard
                key={product.id}
                product={product}
                showPrice={showPrices}
                showQuickView={showQuickView}
                imageSize="medium"
              />
            ))
          ) : (
            <div className="no-products">
              <p>No products found in this collection.</p>
            </div>
          )}
        </div>
        
        {collection?.products?.length > productsToShow && (
          <div className="section-footer">
            <a 
              href={`/collections/${collection.handle}`}
              className="btn btn-view-all"
            >
              View All {collection.title}
            </a>
          </div>
        )}
      </div>
    </section>
  );
};

export default ProductShowcase;

export const schema = {
  name: "Product Showcase",
  category: "section",
  settings: [
    {
      id: "collection",
      type: "collection",
      label: "Collection"
    },
    {
      id: "title",
      type: "text",
      label: "Section Title",
      default: "Featured Products"
    },
    {
      id: "layout",
      type: "select",
      label: "Layout",
      options: [
        { value: "grid", label: "Grid" },
        { value: "carousel", label: "Carousel" },
        { value: "list", label: "List" }
      ],
      default: "grid"
    },
    {
      id: "productsToShow",
      type: "range",
      min: 4,
      max: 12,
      step: 1,
      label: "Products to Show",
      default: 8
    },
    {
      id: "columns",
      type: "range",
      min: 2,
      max: 6,
      step: 1,
      label: "Columns (Grid Layout)",
      default: 4
    },
    {
      id: "showPrices",
      type: "checkbox",
      label: "Show Prices",
      default: true
    },
    {
      id: "showQuickView",
      type: "checkbox",
      label: "Show Quick View",
      default: true
    },
    {
      id: "sortBy",
      type: "select",
      label: "Sort Products By",
      options: [
        { value: "manual", label: "Manual" },
        { value: "price-low-high", label: "Price: Low to High" },
        { value: "price-high-low", label: "Price: High to Low" },
        { value: "title", label: "Alphabetical" }
      ],
      default: "manual"
    }
  ],
  presets: [
    {
      name: "Product Showcase",
      settings: {
        title: "Featured Products",
        layout: "grid",
        productsToShow: 8,
        columns: 4
      }
    }
  ]
};
```

## Step 5: Understanding the Generated Liquid

Save your files and check the generated Liquid:

```bash
cat dist/sections/product-showcase.liquid
```

You'll see that Horizon Bridge intelligently converted your JSX:

**JSX patterns:**
```jsx
{displayProducts.map(product => (
  <ProductCard key={product.id} product={product} />
))}
```

**Became Liquid loops:**
```liquid
{% assign display_products = collection.products | slice: 0, section.settings.productsToShow %}
{% for product in display_products %}
  {% render 'product-card', product: product, showPrice: section.settings.showPrices %}
{% endfor %}
```

**JSX conditionals:**
```jsx
{collection?.description && (
  <p>{collection.description}</p>
)}
```

**Became Liquid conditionals:**
```liquid
{% if collection.description != blank %}
  <p>{{ collection.description }}</p>
{% endif %}
```

**Dynamic styles:**
```jsx
style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
```

**Became Liquid styles:**
```liquid
style="grid-template-columns: repeat({{ section.settings.columns }}, 1fr);"
```

## Step 6: Adding Styling

Let's add CSS to make our component look great. Update `assets/css/theme.css`:

```css
/* Product Showcase Section */
.product-showcase {
  padding: 4rem 0;
  background: #ffffff;
}

.product-showcase .container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 2rem;
}

.product-showcase .section-header {
  text-align: center;
  margin-bottom: 3rem;
}

.product-showcase .section-title {
  font-size: 2.5rem;
  font-weight: bold;
  margin-bottom: 1rem;
  color: #333333;
}

.product-showcase .section-description {
  font-size: 1.1rem;
  color: #666666;
  max-width: 600px;
  margin: 0 auto;
}

/* Product Layout */
.product-layout.layout-grid {
  display: grid;
  gap: 2rem;
}

.product-layout.layout-list {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.product-layout.layout-carousel {
  display: flex;
  overflow-x: auto;
  gap: 1.5rem;
  scroll-snap-type: x mandatory;
}

/* Product Card */
.product-card {
  background: #ffffff;
  border-radius: 8px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  overflow: hidden;
  position: relative;
}

.product-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
}

.product-card.on-sale {
  border: 2px solid #e74c3c;
}

.product-card.sold-out {
  opacity: 0.6;
}

/* Product Image */
.product-image {
  position: relative;
  overflow: hidden;
  aspect-ratio: 1;
}

.product-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.product-card:hover .product-image img {
  transform: scale(1.05);
}

.sale-badge {
  position: absolute;
  top: 1rem;
  left: 1rem;
  background: #e74c3c;
  color: white;
  padding: 0.25rem 0.75rem;
  border-radius: 4px;
  font-size: 0.875rem;
  font-weight: bold;
}

.quick-view-btn {
  position: absolute;
  bottom: 1rem;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.8);
  color: white;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  opacity: 0;
  transition: opacity 0.3s ease;
  cursor: pointer;
}

.product-card:hover .quick-view-btn {
  opacity: 1;
}

/* Product Info */
.product-info {
  padding: 1.5rem;
}

.product-title {
  margin: 0 0 0.5rem 0;
  font-size: 1.25rem;
  font-weight: 600;
  line-height: 1.3;
}

.product-title a {
  color: #333333;
  text-decoration: none;
  transition: color 0.3s ease;
}

.product-title a:hover {
  color: #007bff;
}

.product-vendor {
  font-size: 0.875rem;
  color: #666666;
  margin-bottom: 1rem;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.product-price {
  margin-bottom: 1.5rem;
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.regular-price {
  font-size: 1.25rem;
  font-weight: bold;
  color: #333333;
}

.sale-price {
  font-size: 1.25rem;
  font-weight: bold;
  color: #e74c3c;
}

.original-price {
  font-size: 1rem;
  color: #999999;
  text-decoration: line-through;
}

/* Product Actions */
.product-actions {
  margin-top: auto;
}

.btn {
  display: inline-block;
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 4px;
  font-size: 1rem;
  font-weight: 500;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
  transition: all 0.3s ease;
  width: 100%;
}

.btn-add-to-cart {
  background: #007bff;
  color: white;
}

.btn-add-to-cart:hover {
  background: #0056b3;
  transform: translateY(-1px);
}

.btn-sold-out {
  background: #6c757d;
  color: white;
  cursor: not-allowed;
}

.btn-view-all {
  background: transparent;
  color: #007bff;
  border: 2px solid #007bff;
  width: auto;
  margin: 3rem auto 0;
  display: block;
}

.btn-view-all:hover {
  background: #007bff;
  color: white;
}

/* No Products */
.no-products {
  grid-column: 1 / -1;
  text-align: center;
  padding: 3rem;
  color: #666666;
}

/* Responsive Design */
@media (max-width: 768px) {
  .product-layout.layout-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 1rem;
  }
  
  .product-showcase .container {
    padding: 0 1rem;
  }
  
  .product-showcase .section-title {
    font-size: 2rem;
  }
}

@media (max-width: 480px) {
  .product-layout.layout-grid {
    grid-template-columns: 1fr;
  }
}
```

**Save the CSS file** and watch your development server automatically refresh with beautiful styling!

## Step 7: Testing Your Component

Let's test all the features you've built:

### 1. Test Hot Reload
- Change the section title in the JSX
- Modify the CSS colors
- Add new JSX elements
- Watch everything update instantly

### 2. Test Different Configurations
Edit your component to test different scenarios:

```jsx
// In ProductShowcase.jsx, temporarily change defaults for testing:
const ProductShowcase = ({ 
  collection,
  title = "🛍️ Amazing Products",  // Changed
  layout = "grid",
  productsToShow = 4,  // Changed  
  columns = 2,  // Changed
  showPrices = true,
  showQuickView = true,
  sortBy = "manual"
}) => {
```

### 3. Test Edge Cases
Add some error handling:

```jsx
// Add to the beginning of ProductShowcase
if (!collection) {
  return (
    <section className="product-showcase">
      <div className="container">
        <div className="no-collection">
          <p>Please select a collection to display products.</p>
        </div>
      </div>
    </section>
  );
}
```

## Step 8: Understanding Advanced Patterns

Your component demonstrates several advanced patterns:

### 1. Component Composition
```jsx
// Parent component uses child component
<ProductCard 
  product={product}
  showPrice={showPrices}
  showQuickView={showQuickView}
/>
```

This becomes Liquid includes:
```liquid
{% render 'product-card', 
   product: product, 
   showPrice: section.settings.showPrices %}
```

### 2. Dynamic Styling
```jsx
// JSX dynamic styles
style={{
  gridTemplateColumns: `repeat(${columns}, 1fr)`,
  gap: '2rem'
}}
```

Becomes Liquid inline styles:
```liquid
style="grid-template-columns: repeat({{ section.settings.columns }}, 1fr); gap: 2rem;"
```

### 3. Complex Conditionals
```jsx
// Nested conditional rendering
{isOnSale ? (
  <>
    <span className="original-price">${product.compareAtPrice}</span>
    <span className="sale-price">${product.price}</span>
  </>
) : (
  <span className="regular-price">${product.price}</span>
)}
```

Becomes proper Liquid conditionals:
```liquid
{% if product.compare_at_price > product.price %}
  <span class="original-price">${{ product.compare_at_price | money }}</span>
  <span class="sale-price">${{ product.price | money }}</span>
{% else %}
  <span class="regular-price">${{ product.price | money }}</span>
{% endif %}
```

### 4. Array Operations
```jsx
// JavaScript array methods
const displayProducts = sortedProducts.slice(0, productsToShow);
```

Becomes Liquid filters:
```liquid
{% assign display_products = sorted_products | slice: 0, section.settings.productsToShow %}
```

## Step 9: Building the Complete Theme

Now you have a production-ready component! Let's build the complete theme:

```bash
hzb build --verbose
```

Check your output:

```bash
# See all generated files
find dist -type f | sort

# Check the main section
cat dist/sections/product-showcase.liquid | head -20

# Check the product card snippet  
cat dist/snippets/product-card.liquid | head -20
```

You now have:
- ✅ **Complete Liquid templates** with proper Shopify syntax
- ✅ **JSON schemas** for theme customization
- ✅ **Optimized asset files** with your CSS
- ✅ **Production-ready theme** structure

## Step 10: Advanced Component Features

Let's add some advanced features to showcase more patterns:

### Adding Component Variants

```jsx
// Add variant support to ProductCard
const ProductCard = ({ 
  product, 
  variant = "default",  // New prop
  showPrice = true,
  showQuickView = false,
  imageSize = "medium"
}) => {
  const cardClasses = [
    'product-card',
    `variant-${variant}`,
    isOnSale ? 'on-sale' : '',
    isOutOfStock ? 'sold-out' : ''
  ].filter(Boolean).join(' ');

  return (
    <div className={cardClasses}>
      {/* Rest of component */}
    </div>
  );
};

// Update schema
export const schema = {
  name: "Product Card",
  category: "snippet",
  settings: [
    // ... existing settings
    {
      id: "variant",
      type: "select",
      label: "Card Style",
      options: [
        { value: "default", label: "Default" },
        { value: "minimal", label: "Minimal" },
        { value: "detailed", label: "Detailed" }
      ],
      default: "default"
    }
  ]
};
```

### Adding Loading States

```jsx
const ProductShowcase = ({ collection, isLoading = false, ...props }) => {
  if (isLoading) {
    return (
      <section className="product-showcase">
        <div className="container">
          <div className="loading-state">
            <div className="skeleton-grid">
              {Array.from({ length: 8 }, (_, i) => (
                <div key={i} className="skeleton-card">
                  <div className="skeleton-image"></div>
                  <div className="skeleton-text"></div>
                  <div className="skeleton-text short"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Rest of component...
};
```

## What You've Accomplished

🎉 **Congratulations!** You've built a sophisticated, production-ready component that:

- ✅ **Uses modern JSX patterns** that compile to efficient Liquid
- ✅ **Integrates with Shopify objects** seamlessly
- ✅ **Provides rich customization** through dynamic schemas
- ✅ **Handles edge cases** and error states gracefully
- ✅ **Includes responsive design** and accessibility features
- ✅ **Demonstrates component composition** and reusability
- ✅ **Shows advanced patterns** like conditional rendering and loops

### Key Concepts Mastered

1. **Shopify Object Integration** - Working with products, collections, and variants
2. **Schema Generation** - Creating rich customization options
3. **Component Composition** - Building reusable component libraries
4. **Conditional Logic** - Complex business logic in JSX
5. **Dynamic Styling** - CSS-in-JS patterns that work with Shopify
6. **Error Handling** - Graceful fallbacks and edge cases
7. **Performance Optimization** - Efficient Liquid output generation

## Next Steps

Your component is ready for:
- **Production deployment** to real Shopify stores
- **Further customization** with additional props and styling
- **Team collaboration** as a reusable component library
- **Testing and validation** in different store environments

---

## Ready to Master the Development Workflow?

Now that you can build sophisticated components, let's dive deep into the development experience. You'll learn how to:

- Optimize your hot reload workflow
- Debug components effectively
- Handle complex compilation scenarios
- Set up team development processes

👉 **[Continue to Part 5: Hot Reload and Development Workflow](05-hot-reload-workflow.md)**

---

## Share Your Component!

Built something cool with Horizon Bridge? We'd love to see it!

- **Share screenshots** on Twitter with [@HorizonBridge](https://twitter.com/horizonbridge)
- **Post in Discord** at [discord.gg/horizon-bridge](https://discord.gg/horizon-bridge)
- **Contribute to examples** on [GitHub](https://github.com/horizon-bridge/examples)

Your components help inspire the entire community!

---

*Previous: [Part 3: Getting Started](03-getting-started.md) | Next: [Part 5: Hot Reload Workflow](05-hot-reload-workflow.md)*