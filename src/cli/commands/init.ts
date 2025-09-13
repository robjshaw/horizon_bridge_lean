import { Command } from 'commander';
import inquirer from 'inquirer';
import fs from 'fs-extra';
import path from 'path';
import ora from 'ora';
import chalk from 'chalk';
import { exec } from 'child_process';
import { promisify } from 'util';
import { InitOptions, ProjectTemplate } from '../../types';
import { logger } from '../../logger';
import { ValidationUtils } from '../utils';
import { configManager } from '../../config/manager';

const execAsync = promisify(exec);

export class InitCommand {
  static create(): Command {
    return new Command('init')
      .description('Initialize a new Horizon Bridge project')
      .argument('[project-name]', 'Name of the project')
      .option('-t, --template <template>', 'Project template to use', 'basic')
      .option('--skip-install', 'Skip npm install')
      .option('--skip-git', 'Skip git initialization')
      .action(async (projectName?: string, options?: InitOptions) => {
        await InitCommand.execute(projectName, options);
      });
  }

  static async execute(projectName?: string, options: InitOptions = {}): Promise<void> {
    try {
      logger.info(chalk.blue('🚀 Initializing new Horizon Bridge project...'));

      // Validate Node.js version
      if (!ValidationUtils.validateNodeVersion()) {
        process.exit(1);
      }

      // Get project name
      const name = projectName || await this.promptProjectName();
      
      if (!ValidationUtils.validateProjectName(name)) {
        process.exit(1);
      }

      const projectPath = path.resolve(process.cwd(), name);

      // Check if directory already exists
      if (!await ValidationUtils.validateDirectory(projectPath, false)) {
        process.exit(1);
      }

      // Get template
      const template = await this.getTemplate(options.template);

      // Create project
      await this.createProject(name, projectPath, template, options);

      logger.info(chalk.green('✅ Project initialized successfully!'));
      logger.info(chalk.yellow('\nNext steps:'));
      logger.info(`  cd ${name}`);
      logger.info('  hzb config --interactive');
      logger.info('  hzb dev');

    } catch (error) {
      logger.error('Failed to initialize project:', error);
      process.exit(1);
    }
  }

  private static async promptProjectName(): Promise<string> {
    const { name } = await inquirer.prompt([
      {
        type: 'input',
        name: 'name',
        message: 'Project name:',
        validate: (input: string) => {
          if (!input.trim()) {
            return 'Project name is required';
          }
          return ValidationUtils.validateProjectName(input) || 'Invalid project name';
        },
      },
    ]);

    return name;
  }

  private static async getTemplate(templateName = 'basic'): Promise<ProjectTemplate> {
    const templates: ProjectTemplate[] = [
      {
        name: 'basic',
        description: 'Basic Shopify theme with sample components',
        path: 'basic',
      },
      {
        name: 'ecommerce',
        description: 'E-commerce focused theme template',
        path: 'ecommerce',
      },
    ];

    const template = templates.find(t => t.name === templateName);
    if (!template) {
      throw new Error(`Template '${templateName}' not found`);
    }

    return template;
  }

  private static async createProject(
    name: string,
    projectPath: string,
    template: ProjectTemplate,
    options: InitOptions
  ): Promise<void> {
    const spinner = ora('Creating project structure...').start();

    try {
      // Create project directory
      await fs.ensureDir(projectPath);

      // Copy template files
      await this.copyTemplate(projectPath, template);

      // Update package.json with project name
      await this.updatePackageJson(projectPath, name);

      // Create default config
      await this.createDefaultConfig(projectPath);

      spinner.succeed('Project structure created');

      // Initialize git repository
      if (!options.skipInstall) {
        await this.initializeGit(projectPath);
      }

      // Install dependencies
      if (!options.skipInstall) {
        await this.installDependencies(projectPath);
      }

    } catch (error) {
      spinner.fail('Failed to create project');
      throw error;
    }
  }

  private static async copyTemplate(projectPath: string, template: ProjectTemplate): Promise<void> {
    // Create basic project structure
    const dirs = [
      'src/components',
      'src/sections',
      'src/layout',
      'assets/css',
      'assets/js',
      'assets/images',
    ];

    for (const dir of dirs) {
      await fs.ensureDir(path.join(projectPath, dir));
    }

    // Create sample files
    await this.createSampleFiles(projectPath);
  }

  private static async createSampleFiles(projectPath: string): Promise<void> {
    // Sample component
    const sampleComponent = `import React from 'react';

interface ProductCardProps {
  title: string;
  price: number;
  image?: string;
  onAddToCart?: () => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  title,
  price,
  image,
  onAddToCart
}) => {
  return (
    <div className="product-card">
      {image && <img src={image} alt={title} className="product-image" />}
      <h3 className="product-title">{title}</h3>
      <p className="product-price">\${price}</p>
      {onAddToCart && (
        <button onClick={onAddToCart} className="add-to-cart-btn">
          Add to Cart
        </button>
      )}
    </div>
  );
};

// Shopify schema for this component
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
    },
    {
      id: 'image',
      type: 'image_picker',
      label: 'Product Image'
    }
  ]
};
`;

    await fs.writeFile(
      path.join(projectPath, 'src/components/ProductCard.jsx'),
      sampleComponent
    );

    // Sample section
    const sampleSection = `import React from 'react';
import { ProductCard } from '../components/ProductCard';

interface HeroSectionProps {
  heading: string;
  subheading?: string;
  backgroundImage?: string;
  showProducts?: boolean;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  heading,
  subheading,
  backgroundImage,
  showProducts = false
}) => {
  return (
    <section className="hero-section" style={{backgroundImage: \`url(\${backgroundImage})\`}}>
      <div className="hero-content">
        <h1>{heading}</h1>
        {subheading && <p>{subheading}</p>}
        
        {showProducts && (
          <div className="featured-products">
            <ProductCard 
              title="Featured Product" 
              price={49.99} 
              onAddToCart={() => console.log('Add to cart')}
            />
          </div>
        )}
      </div>
    </section>
  );
};

export const schema = {
  name: 'Hero Section',
  category: 'section',
  settings: [
    {
      id: 'heading',
      type: 'text',
      label: 'Heading',
      default: 'Welcome to Our Store'
    },
    {
      id: 'subheading',
      type: 'textarea',
      label: 'Subheading'
    },
    {
      id: 'backgroundImage',
      type: 'image_picker',
      label: 'Background Image'
    },
    {
      id: 'showProducts',
      type: 'checkbox',
      label: 'Show Featured Products',
      default: false
    }
  ]
};
`;

    await fs.writeFile(
      path.join(projectPath, 'src/sections/hero.jsx'),
      sampleSection
    );

    // Sample CSS
    const sampleCSS = `.product-card {
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 1rem;
  margin: 1rem;
  text-align: center;
}

.product-image {
  width: 100%;
  max-width: 200px;
  height: auto;
  border-radius: 4px;
}

.product-title {
  font-size: 1.2rem;
  margin: 0.5rem 0;
}

.product-price {
  font-size: 1.1rem;
  font-weight: bold;
  color: #007bff;
}

.add-to-cart-btn {
  background-color: #007bff;
  color: white;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
}

.hero-section {
  min-height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-size: cover;
  background-position: center;
}

.hero-content {
  text-align: center;
  color: white;
  max-width: 600px;
  padding: 2rem;
}

.featured-products {
  display: flex;
  justify-content: center;
  margin-top: 2rem;
}
`;

    await fs.writeFile(
      path.join(projectPath, 'assets/css/theme.css'),
      sampleCSS
    );
  }

  private static async updatePackageJson(projectPath: string, name: string): Promise<void> {
    const packageJsonPath = path.join(projectPath, 'package.json');
    const packageJson = {
      name,
      version: '1.0.0',
      description: 'Shopify Horizon theme built with Horizon Bridge',
      scripts: {
        build: 'hzb build',
        dev: 'hzb dev',
        deploy: 'hzb deploy',
        lint: 'hzb lint',
        'hzb:build': 'echo "Run: hzb build (or set up hzb alias)"',
        'hzb:help': 'echo "Set up alias: alias hzb=\'node /path/to/horizon-bridge-lean/dist/cli/index.js\'"'
      },
      dependencies: {
        react: '^18.0.0',
        '@types/react': '^18.0.0'
      },
      devDependencies: {
        'horizon-bridge-lean': 'latest'
      }
    };

    await fs.writeJson(packageJsonPath, packageJson, { spaces: 2 });
  }

  private static async createDefaultConfig(projectPath: string): Promise<void> {
    const defaultConfig = configManager.getDefaultConfig();
    const configPath = path.join(projectPath, 'horizon.config.js');
    
    const configContent = `module.exports = ${JSON.stringify(defaultConfig, null, 2)};
`;
    
    await fs.writeFile(configPath, configContent);
  }

  private static async initializeGit(projectPath: string): Promise<void> {
    const spinner = ora('Initializing git repository...').start();
    
    try {
      await execAsync('git init', { cwd: projectPath });
      
      // Create .gitignore
      const gitignore = `node_modules/
dist/
.env
.env.local
horizon.config.local.js
*.log
.DS_Store
`;
      
      await fs.writeFile(path.join(projectPath, '.gitignore'), gitignore);
      
      spinner.succeed('Git repository initialized');
    } catch (error) {
      spinner.warn('Failed to initialize git repository');
      logger.debug('Git init error:', error);
    }
  }

  private static async installDependencies(projectPath: string): Promise<void> {
    const spinner = ora('Installing dependencies...').start();
    
    try {
      await execAsync('npm install', { cwd: projectPath });
      spinner.succeed('Dependencies installed');
    } catch (error) {
      spinner.warn('Failed to install dependencies. You can run "npm install" manually.');
      logger.debug('npm install error:', error);
    }
  }
}