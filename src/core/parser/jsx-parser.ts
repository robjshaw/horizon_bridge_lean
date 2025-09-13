import { parse, ParserOptions } from '@babel/parser';
import traverse, { NodePath } from '@babel/traverse';
import * as t from '@babel/types';
import fs from 'fs-extra';
import path from 'path';
import { logger } from '../../logger';
import { ParsedComponent, ComponentProp, ComponentSchema, CompilationError } from '../../types/component';

export class JSXParser {
  private parserOptions: ParserOptions = {
    sourceType: 'module',
    allowImportExportEverywhere: true,
    allowReturnOutsideFunction: true,
    plugins: [
      'jsx',
      'typescript',
      'decorators-legacy',
      'classProperties',
      'asyncGenerators',
      'functionBind',
      'exportDefaultFrom',
      'exportNamespaceFrom',
      'dynamicImport',
      'nullishCoalescingOperator',
      'optionalChaining',
    ],
  };

  /**
   * Parse a JSX component file and extract component information
   */
  async parseComponent(filePath: string): Promise<ParsedComponent> {
    try {
      logger.debug(`Parsing component file: ${filePath}`);
      
      const content = await fs.readFile(filePath, 'utf-8');
      const ast = parse(content, this.parserOptions);
      
      const component: Partial<ParsedComponent> = {
        filePath,
        jsxCode: content,
        imports: [],
        dependencies: [],
        props: [],
      };

      // Extract component information from AST
      await this.extractComponentInfo(ast, component);
      
      if (!component.name) {
        throw new Error(`No exported component found in ${filePath}`);
      }

      logger.debug(`Successfully parsed component: ${component.name}`);
      return component as ParsedComponent;

    } catch (error) {
      logger.error(`Failed to parse component ${filePath}:`, error);
      throw error;
    }
  }

  /**
   * Parse multiple component files
   */
  async parseComponents(filePaths: string[]): Promise<ParsedComponent[]> {
    const components: ParsedComponent[] = [];
    const errors: CompilationError[] = [];

    for (const filePath of filePaths) {
      try {
        const component = await this.parseComponent(filePath);
        components.push(component);
      } catch (error) {
        errors.push({
          type: 'parse',
          message: error instanceof Error ? error.message : 'Unknown parsing error',
          file: filePath,
        });
      }
    }

    if (errors.length > 0) {
      logger.warn(`Encountered ${errors.length} parsing errors`);
      errors.forEach(error => logger.error(`Parse error in ${error.file}: ${error.message}`));
    }

    return components;
  }

  /**
   * Extract component information from AST
   */
  private async extractComponentInfo(ast: t.File, component: Partial<ParsedComponent>): Promise<void> {
    traverse(ast, {
      // Extract imports
      ImportDeclaration: (path: NodePath<t.ImportDeclaration>) => {
        const source = path.node.source.value;
        component.imports!.push(source);
        
        // Track React and other dependencies
        if (source === 'react' || source.startsWith('react/')) {
          component.dependencies!.push('react');
        }
      },

      // Extract exported components
      ExportNamedDeclaration: (path: NodePath<t.ExportNamedDeclaration>) => {
        this.extractFromExportDeclaration(path, component);
      },

      ExportDefaultDeclaration: (path: NodePath<t.ExportDefaultDeclaration>) => {
        this.extractFromDefaultExport(path, component);
      },

      // Extract variable declarations (for schema exports)
      VariableDeclaration: (path: NodePath<t.VariableDeclaration>) => {
        this.extractSchemaFromVariable(path, component);
      },
    });
  }

  /**
   * Extract component from named export declaration
   */
  private extractFromExportDeclaration(path: NodePath<t.ExportNamedDeclaration>, component: Partial<ParsedComponent>): void {
    const declaration = path.node.declaration;
    
    if (t.isVariableDeclaration(declaration)) {
      declaration.declarations.forEach(declarator => {
        if (t.isIdentifier(declarator.id)) {
          const name = declarator.id.name;
          
          // Check if this is a React component (function or arrow function)
          if (this.isReactComponent(declarator.init)) {
            component.name = name;
            component.exportedName = name;
            
            // Extract props from component function
            this.extractPropsFromFunction(declarator.init, component);
          }
        }
      });
    }
    
    if (t.isFunctionDeclaration(declaration) && declaration.id) {
      const name = declaration.id.name;
      if (this.isReactComponent(declaration)) {
        component.name = name;
        component.exportedName = name;
        this.extractPropsFromFunction(declaration, component);
      }
    }
  }

  /**
   * Extract component from default export
   */
  private extractFromDefaultExport(path: NodePath<t.ExportDefaultDeclaration>, component: Partial<ParsedComponent>): void {
    const declaration = path.node.declaration;
    
    if (t.isIdentifier(declaration)) {
      // Default export of an identifier
      component.exportedName = declaration.name;
      if (!component.name) {
        component.name = declaration.name;
      }
    } else if (this.isReactComponent(declaration)) {
      // Direct function export
      const fileName = 'component'; // Default name
      const baseName = fileName;
      component.name = component.name || baseName;
      component.exportedName = 'default';
      this.extractPropsFromFunction(declaration, component);
    }
  }

  /**
   * Extract schema from variable declaration
   */
  private extractSchemaFromVariable(path: NodePath<t.VariableDeclaration>, component: Partial<ParsedComponent>): void {
    path.node.declarations.forEach(declarator => {
      if (t.isIdentifier(declarator.id) && declarator.id.name === 'schema') {
        if (t.isObjectExpression(declarator.init)) {
          try {
            component.schema = this.parseSchemaObject(declarator.init);
          } catch (error) {
            logger.warn(`Failed to parse schema object: ${error}`);
          }
        }
      }
    });
  }

  /**
   * Check if a node represents a React component
   */
  private isReactComponent(node: t.Node | null | undefined): boolean {
    if (!node) return false;
    
    // Function declaration or expression
    if (t.isFunctionDeclaration(node) || t.isFunctionExpression(node)) {
      return true;
    }
    
    // Arrow function
    if (t.isArrowFunctionExpression(node)) {
      return true;
    }
    
    // Variable declarator with function
    if (t.isVariableDeclarator(node) && this.isReactComponent(node.init)) {
      return true;
    }
    
    return false;
  }

  /**
   * Extract props from component function
   */
  private extractPropsFromFunction(node: t.Node | null | undefined, component: Partial<ParsedComponent>): void {
    if (!node) return;
    
    let params: (t.Identifier | t.Pattern | t.RestElement)[] = [];
    
    if (t.isFunctionDeclaration(node) || t.isFunctionExpression(node)) {
      params = node.params;
    } else if (t.isArrowFunctionExpression(node)) {
      params = node.params;
    }
    
    // Usually props is the first parameter
    if (params.length > 0) {
      const propsParam = params[0];
      component.props = this.extractPropsFromPattern(propsParam);
    }
  }

  /**
   * Extract props from function parameter pattern
   */
  private extractPropsFromPattern(pattern: t.Identifier | t.Pattern | t.RestElement): ComponentProp[] {
    const props: ComponentProp[] = [];
    
    if (t.isIdentifier(pattern)) {
      // Simple props parameter
      props.push({
        name: pattern.name,
        type: 'any',
        optional: false,
      });
    } else if (t.isObjectPattern(pattern)) {
      // Destructured props
      pattern.properties.forEach(prop => {
        if (t.isObjectProperty(prop) && t.isIdentifier(prop.key)) {
          props.push({
            name: prop.key.name,
            type: 'any', // TODO: Extract type from TypeScript annotations
            optional: false, // TODO: Determine from destructuring
          });
        }
      });
    }
    
    return props;
  }

  /**
   * Parse schema object expression to ComponentSchema
   */
  private parseSchemaObject(objExpr: t.ObjectExpression): ComponentSchema {
    const schema: Partial<ComponentSchema> = {};
    
    objExpr.properties.forEach(prop => {
      if (t.isObjectProperty(prop) && t.isIdentifier(prop.key) && t.isExpression(prop.value)) {
        const key = prop.key.name;
        const value = this.evaluateExpression(prop.value);
        
        switch (key) {
          case 'name':
            if (typeof value === 'string') schema.name = value;
            break;
          case 'tag':
            if (typeof value === 'string') schema.tag = value;
            break;
          case 'category':
            if (typeof value === 'string') schema.category = value as any;
            break;
          case 'settings':
            if (Array.isArray(value)) schema.settings = value;
            break;
          case 'blocks':
            if (Array.isArray(value)) schema.blocks = value;
            break;
          case 'presets':
            if (Array.isArray(value)) schema.presets = value;
            break;
        }
      }
    });
    
    return schema as ComponentSchema;
  }

  /**
   * Evaluate simple expressions to their values
   */
  private evaluateExpression(node: t.Expression): any {
    if (t.isStringLiteral(node)) {
      return node.value;
    } else if (t.isNumericLiteral(node)) {
      return node.value;
    } else if (t.isBooleanLiteral(node)) {
      return node.value;
    } else if (t.isArrayExpression(node)) {
      return node.elements.map(elem => elem && t.isExpression(elem) ? this.evaluateExpression(elem) : null);
    } else if (t.isObjectExpression(node)) {
      const obj: any = {};
      node.properties.forEach(prop => {
        if (t.isObjectProperty(prop) && t.isIdentifier(prop.key) && t.isExpression(prop.value)) {
          obj[prop.key.name] = this.evaluateExpression(prop.value);
        }
      });
      return obj;
    }
    
    return undefined;
  }
}