import { parse } from '@babel/parser';
import traverse, { NodePath } from '@babel/traverse';
import * as t from '@babel/types';
import { ParsedComponent, CompilationError } from '../../types/component';
import { logger } from '../../logger';

export class LiquidGenerator {
  private indentLevel: number = 0;
  private settingsMap: Map<string, any> = new Map();

  /**
   * Generate Liquid template from JSX component
   */
  generateLiquidTemplate(component: ParsedComponent): string {
    try {
      logger.debug(`Generating Liquid template for ${component.name}, exportedName: ${component.exportedName}`);

      // Parse the JSX code
      const ast = parse(component.jsxCode, {
        sourceType: 'module',
        plugins: ['jsx', 'typescript'],
      });

      // Build settings map from schema
      this.buildSettingsMap(component);

      // Find the main component function and extract its JSX return
      let liquidCode = '';
      
      traverse(ast, {
        // Find the main component export and traverse it directly
        VariableDeclarator: (path: NodePath<t.VariableDeclarator>) => {
          if (t.isIdentifier(path.node.id) && 
              path.node.id.name === component.exportedName &&
              t.isArrowFunctionExpression(path.node.init)) {
            logger.debug(`Found component variable declarator: ${component.exportedName}`);
            
            // Traverse the arrow function body for return statements
            if (t.isBlockStatement(path.node.init.body)) {
              path.traverse({
                ReturnStatement: (returnPath: NodePath<t.ReturnStatement>) => {
                  logger.debug(`Found return statement in arrow component ${component.exportedName}`);
                  const jsxElement = returnPath.node.argument;
                  if (jsxElement) {
                    liquidCode = this.convertJSXToLiquid(jsxElement);
                  }
                },
              });
            }
          }
        },
        
        FunctionDeclaration: (path: NodePath<t.FunctionDeclaration>) => {
          if (path.node.id?.name === component.exportedName) {
            logger.debug(`Found component function declaration: ${component.exportedName}`);
            // For function declarations, traverse directly
            path.traverse({
              ReturnStatement: (returnPath: NodePath<t.ReturnStatement>) => {
                logger.debug(`Found return statement in function component ${component.exportedName}`);
                const jsxElement = returnPath.node.argument;
                if (jsxElement) {
                  liquidCode = this.convertJSXToLiquid(jsxElement);
                }
              },
            });
          }
        },
      });

      if (!liquidCode) {
        throw new Error(`No JSX return found in component ${component.name}`);
      }

      // Wrap in Shopify section/block structure if needed
      return this.wrapInShopifyStructure(liquidCode, component);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(`Failed to generate Liquid for ${component.name}: ${errorMessage}`);
      if (error instanceof Error && error.stack) {
        logger.debug(`Stack trace: ${error.stack}`);
      }
      throw error;
    }
  }

  /**
   * Build a map of settings for easy lookup during conversion
   */
  private buildSettingsMap(component: ParsedComponent): void {
    this.settingsMap.clear();
    
    if (component.schema?.settings) {
      component.schema.settings.forEach(setting => {
        this.settingsMap.set(setting.id, setting);
      });
    }

    // Also map from component props
    component.props.forEach(prop => {
      if (!this.settingsMap.has(prop.name)) {
        this.settingsMap.set(prop.name, {
          id: prop.name,
          type: 'text',
          default: prop.defaultValue,
        });
      }
    });
  }

  /**
   * Check if we're inside the main component function
   */
  private isInMainComponent(path: NodePath, componentName: string): boolean {
    let current: any = path;
    
    logger.debug(`Checking if path is in component: ${componentName}`);
    
    // Traverse up the AST to find the component function
    while (current) {
      logger.debug(`Checking node type: ${current.node?.type}`);
      
      // Check for function declaration: function ComponentName() { ... }
      if (t.isFunctionDeclaration(current.node) && current.node.id?.name === componentName) {
        logger.debug(`Found function declaration match for ${componentName}`);
        return true;
      }
      
      // Check for variable declarator: const ComponentName = () => { ... }
      if (t.isVariableDeclarator(current.node) && 
          t.isIdentifier(current.node.id) && 
          current.node.id.name === componentName) {
        logger.debug(`Found variable declarator match for ${componentName}`);
        return true;
      }
      
      // Check for arrow function assigned to variable
      if (t.isArrowFunctionExpression(current.node)) {
        const parent = current.parent;
        if (t.isVariableDeclarator(parent) && 
            t.isIdentifier(parent.id) && 
            parent.id.name === componentName) {
          logger.debug(`Found arrow function match for ${componentName}`);
          return true;
        }
      }
      
      current = current.parent;
    }
    logger.debug(`No match found for component ${componentName}`);
    return false;
  }

  /**
   * Check if this is the main component arrow function
   */
  private isMainComponent(path: NodePath<t.ArrowFunctionExpression>, componentName: string): boolean {
    const parent = path.parent;
    if (t.isVariableDeclarator(parent) && t.isIdentifier(parent.id) && parent.id.name === componentName) {
      return true;
    }
    return false;
  }

  /**
   * Convert JSX AST node to Liquid template string
   */
  private convertJSXToLiquid(node: t.Node): string {
    if (t.isJSXElement(node)) {
      return this.convertJSXElement(node);
    } else if (t.isJSXFragment(node)) {
      return this.convertJSXFragment(node);
    } else if (t.isJSXExpressionContainer(node)) {
      return this.convertJSXExpression(node);
    } else if (t.isJSXText(node)) {
      return this.escapeAndTrimText(node.value);
    } else if (t.isStringLiteral(node)) {
      return node.value;
    } else if (t.isTemplateLiteral(node)) {
      return this.convertTemplateLiteral(node);
    } else if (t.isConditionalExpression(node)) {
      return this.convertConditionalExpression(node);
    } else if (t.isLogicalExpression(node)) {
      return this.convertLogicalExpression(node);
    }

    logger.warn(`Unsupported JSX node type: ${node.type}`);
    return '';
  }

  /**
   * Convert JSX element to Liquid
   */
  private convertJSXElement(element: t.JSXElement): string {
    const tagName = this.getJSXElementName(element.openingElement);
    const attributes = this.convertJSXAttributes(element.openingElement.attributes);
    const children = element.children.map(child => this.convertJSXToLiquid(child)).join('');

    // Handle self-closing elements
    if (element.openingElement.selfClosing) {
      return `<${tagName}${attributes}>`;
    }

    return `<${tagName}${attributes}>${children}</${tagName}>`;
  }

  /**
   * Convert JSX fragment to Liquid
   */
  private convertJSXFragment(fragment: t.JSXFragment): string {
    return fragment.children.map(child => this.convertJSXToLiquid(child)).join('');
  }

  /**
   * Convert JSX expression container to Liquid
   */
  private convertJSXExpression(container: t.JSXExpressionContainer): string {
    const expression = container.expression;
    
    if (t.isJSXEmptyExpression(expression)) {
      return '';
    }

    return this.convertExpressionToLiquid(expression as t.Expression);
  }

  /**
   * Convert JavaScript expression to Liquid
   */
  private convertExpressionToLiquid(expression: t.Expression): string {
    if (t.isIdentifier(expression)) {
      // Check if this is a prop/setting reference
      if (this.settingsMap.has(expression.name)) {
        return `{{ section.settings.${expression.name} }}`;
      }
      return `{{ ${expression.name} }}`;
    }

    if (t.isMemberExpression(expression)) {
      return this.convertMemberExpression(expression);
    }

    if (t.isStringLiteral(expression)) {
      return expression.value;
    }

    if (t.isNumericLiteral(expression)) {
      return expression.value.toString();
    }

    if (t.isBooleanLiteral(expression)) {
      return expression.value.toString();
    }

    if (t.isTemplateLiteral(expression)) {
      return this.convertTemplateLiteral(expression);
    }

    if (t.isConditionalExpression(expression)) {
      return this.convertConditionalExpression(expression);
    }

    if (t.isLogicalExpression(expression)) {
      return this.convertLogicalExpression(expression);
    }

    if (t.isBinaryExpression(expression)) {
      return this.convertBinaryExpression(expression);
    }

    logger.warn(`Unsupported expression type: ${expression.type}`);
    return '';
  }

  /**
   * Convert member expression (object.property) to Liquid
   */
  private convertMemberExpression(expr: t.MemberExpression): string {
    const object = t.isIdentifier(expr.object) ? expr.object.name : 'unknown';
    const property = t.isIdentifier(expr.property) ? expr.property.name : 
                     t.isStringLiteral(expr.property) ? expr.property.value : 'unknown';

    // Handle common Shopify objects
    if (object === 'product' || object === 'collection' || object === 'cart' || object === 'customer') {
      return `{{ ${object}.${property} }}`;
    }

    // Handle settings access
    if (object === 'settings' || object === 'props') {
      return `{{ section.settings.${property} }}`;
    }

    return `{{ ${object}.${property} }}`;
  }

  /**
   * Convert template literal to Liquid
   */
  private convertTemplateLiteral(literal: t.TemplateLiteral): string {
    let result = '';
    
    for (let i = 0; i < literal.quasis.length; i++) {
      result += literal.quasis[i].value.cooked || literal.quasis[i].value.raw;
      
      if (i < literal.expressions.length) {
        const expr = literal.expressions[i];
        if (t.isExpression(expr)) {
          result += this.convertExpressionToLiquid(expr);
        }
      }
    }
    
    return result;
  }

  /**
   * Convert conditional expression (ternary) to Liquid
   */
  private convertConditionalExpression(expr: t.ConditionalExpression): string {
    const test = this.convertExpressionToLiquid(expr.test);
    const consequent = this.convertExpressionToLiquid(expr.consequent);
    const alternate = this.convertExpressionToLiquid(expr.alternate);

    return `{% if ${test} %}${consequent}{% else %}${alternate}{% endif %}`;
  }

  /**
   * Convert logical expression (&& ||) to Liquid
   */
  private convertLogicalExpression(expr: t.LogicalExpression): string {
    const left = this.convertExpressionToLiquid(expr.left);
    const right = this.convertExpressionToLiquid(expr.right);

    if (expr.operator === '&&') {
      return `{% if ${left} %}${right}{% endif %}`;
    } else if (expr.operator === '||') {
      return `{% unless ${left} %}${right}{% endunless %}`;
    }

    return '';
  }

  /**
   * Convert binary expression to Liquid
   */
  private convertBinaryExpression(expr: t.BinaryExpression): string {
    const left = t.isExpression(expr.left) ? this.convertExpressionToLiquid(expr.left) : '';
    const right = t.isExpression(expr.right) ? this.convertExpressionToLiquid(expr.right) : '';
    const operator = this.convertOperatorToLiquid(expr.operator);

    return `${left} ${operator} ${right}`;
  }

  /**
   * Convert JavaScript operator to Liquid operator
   */
  private convertOperatorToLiquid(operator: string): string {
    const operatorMap: Record<string, string> = {
      '===': '==',
      '!==': '!=',
      '&&': 'and',
      '||': 'or',
    };

    return operatorMap[operator] || operator;
  }

  /**
   * Get JSX element tag name
   */
  private getJSXElementName(openingElement: t.JSXOpeningElement): string {
    if (t.isJSXIdentifier(openingElement.name)) {
      return openingElement.name.name;
    }
    return 'div'; // fallback
  }

  /**
   * Convert JSX attributes to HTML attributes with Liquid values
   */
  private convertJSXAttributes(attributes: (t.JSXAttribute | t.JSXSpreadAttribute)[]): string {
    const attrs: string[] = [];

    attributes.forEach(attr => {
      if (t.isJSXAttribute(attr) && t.isJSXIdentifier(attr.name)) {
        const name = attr.name.name;
        let value = '';

        if (attr.value) {
          if (t.isStringLiteral(attr.value)) {
            value = `"${attr.value.value}"`;
          } else if (t.isJSXExpressionContainer(attr.value)) {
            const liquidValue = this.convertExpressionToLiquid(attr.value.expression as t.Expression);
            value = `"${liquidValue}"`;
          }
        }

        // Handle special React attributes
        if (name === 'className') {
          attrs.push(`class=${value}`);
        } else if (name.startsWith('on') && name.length > 2) {
          // Skip event handlers - they don't translate to Liquid
          logger.debug(`Skipping event handler: ${name}`);
        } else {
          attrs.push(value ? `${name}=${value}` : name);
        }
      }
    });

    return attrs.length > 0 ? ' ' + attrs.join(' ') : '';
  }

  /**
   * Escape and clean up text content
   */
  private escapeAndTrimText(text: string): string {
    return text
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Wrap generated Liquid in appropriate Shopify structure
   */
  private wrapInShopifyStructure(liquidCode: string, component: ParsedComponent): string {
    const category = component.schema?.category || 'snippet';

    switch (category) {
      case 'section':
        return this.wrapAsSection(liquidCode, component);
      case 'block':
        return this.wrapAsBlock(liquidCode, component);
      default:
        return liquidCode;
    }
  }

  /**
   * Wrap as Shopify section
   */
  private wrapAsSection(liquidCode: string, component: ParsedComponent): string {
    return `<div class="section-${this.kebabCase(component.name)}">
  ${liquidCode}
</div>

{% schema %}
  ${JSON.stringify(component.schema, null, 2)}
{% endschema %}`;
  }

  /**
   * Wrap as Shopify block
   */
  private wrapAsBlock(liquidCode: string, component: ParsedComponent): string {
    return `<div class="block-${this.kebabCase(component.name)}" {{ block.shopify_attributes }}>
  ${liquidCode}
</div>`;
  }

  /**
   * Convert string to kebab-case
   */
  private kebabCase(str: string): string {
    return str
      .replace(/([a-z])([A-Z])/g, '$1-$2')
      .toLowerCase();
  }
}