import { ParsedComponent, ComponentSchema, ComponentSetting } from '../../types/component';
import { logger } from '../../logger';

export class SchemaGenerator {
  /**
   * Generate Shopify-compatible JSON schema from component
   */
  generateSchema(component: ParsedComponent): string {
    try {
      logger.debug(`Generating schema for ${component.name}`);

      const schema = this.buildShopifySchema(component);
      this.validateSchema(schema);

      return JSON.stringify(schema, null, 2);
    } catch (error) {
      logger.error(`Failed to generate schema for ${component.name}:`, error);
      throw error;
    }
  }

  /**
   * Build Shopify-compatible schema object
   */
  private buildShopifySchema(component: ParsedComponent): any {
    const schema = component.schema || {};
    
    const shopifySchema: any = {
      name: schema.name || component.name,
      tag: schema.tag || this.generateTag(component.name),
      class: schema.class || this.generateClassName(component.name),
    };

    // Add category-specific fields
    if (schema.category === 'section') {
      this.addSectionFields(shopifySchema, schema);
    } else if (schema.category === 'block') {
      this.addBlockFields(shopifySchema, schema);
    }

    // Add settings
    if (schema.settings && schema.settings.length > 0) {
      shopifySchema.settings = this.processSettings(schema.settings);
    } else if (component.props.length > 0) {
      shopifySchema.settings = this.generateSettingsFromProps(component);
    }

    // Add blocks if present
    if (schema.blocks && schema.blocks.length > 0) {
      shopifySchema.blocks = this.processBlocks(schema.blocks);
    }

    // Add presets if present
    if (schema.presets && schema.presets.length > 0) {
      shopifySchema.presets = this.processPresets(schema.presets);
    }

    // Add default preset if not exists
    if (!shopifySchema.presets && shopifySchema.settings) {
      shopifySchema.presets = [this.generateDefaultPreset(component.name, shopifySchema.settings)];
    }

    // Add template restrictions
    if (schema.enabled_on) {
      shopifySchema.enabled_on = schema.enabled_on;
    }

    if (schema.disabled_on) {
      shopifySchema.disabled_on = schema.disabled_on;
    }

    // Add localization if present
    if (schema.locales) {
      shopifySchema.locales = schema.locales;
    }

    return shopifySchema;
  }

  /**
   * Add section-specific fields
   */
  private addSectionFields(shopifySchema: any, schema: ComponentSchema): void {
    if (schema.limit) {
      shopifySchema.limit = schema.limit;
    }

    // Sections can have templates restriction
    if (schema.templates) {
      shopifySchema.templates = schema.templates;
    }
  }

  /**
   * Add block-specific fields
   */
  private addBlockFields(shopifySchema: any, schema: ComponentSchema): void {
    shopifySchema.type = schema.tag || this.generateTag(schema.name);
  }

  /**
   * Process and validate settings
   */
  private processSettings(settings: ComponentSetting[]): any[] {
    return settings.map(setting => this.processShopifySetting(setting));
  }

  /**
   * Process individual Shopify setting
   */
  private processShopifySetting(setting: ComponentSetting): any {
    const shopifySetting: any = {
      type: setting.type,
      id: setting.id,
      label: setting.label,
    };

    // Add optional fields
    if (setting.default !== undefined) {
      shopifySetting.default = setting.default;
    }

    if (setting.info) {
      shopifySetting.info = setting.info;
    }

    // Type-specific fields
    switch (setting.type) {
      case 'select':
        if (setting.options) {
          shopifySetting.options = setting.options;
        }
        break;
      
      case 'range':
        if (setting.min !== undefined) shopifySetting.min = setting.min;
        if (setting.max !== undefined) shopifySetting.max = setting.max;
        if (setting.step !== undefined) shopifySetting.step = setting.step;
        if (setting.unit) shopifySetting.unit = setting.unit;
        break;

      case 'number':
        if (setting.min !== undefined) shopifySetting.min = setting.min;
        if (setting.max !== undefined) shopifySetting.max = setting.max;
        break;
    }

    return shopifySetting;
  }

  /**
   * Generate settings from component props
   */
  private generateSettingsFromProps(component: ParsedComponent): any[] {
    return component.props.map(prop => {
      const setting: any = {
        type: this.mapPropTypeToShopifyType(prop.type),
        id: prop.name,
        label: this.humanizeString(prop.name),
      };

      if (prop.defaultValue !== undefined) {
        setting.default = prop.defaultValue;
      }

      if (prop.description) {
        setting.info = prop.description;
      }

      return setting;
    });
  }

  /**
   * Process blocks configuration
   */
  private processBlocks(blocks: any[]): any[] {
    return blocks.map(block => ({
      type: block.type,
      name: block.name,
      settings: block.settings ? this.processSettings(block.settings) : [],
    }));
  }

  /**
   * Process presets configuration
   */
  private processPresets(presets: any[]): any[] {
    return presets.map(preset => ({
      name: preset.name,
      settings: preset.settings || {},
      blocks: preset.blocks || [],
    }));
  }

  /**
   * Generate a default preset
   */
  private generateDefaultPreset(componentName: string, settings: any[]): any {
    const defaultSettings: any = {};

    settings.forEach(setting => {
      if (setting.default !== undefined) {
        defaultSettings[setting.id] = setting.default;
      }
    });

    return {
      name: `Default ${componentName}`,
      settings: defaultSettings,
    };
  }

  /**
   * Generate tag name from component name
   */
  private generateTag(name: string): string {
    return name
      .replace(/([A-Z])/g, '_$1')
      .toLowerCase()
      .replace(/^_/, '');
  }

  /**
   * Generate CSS class name from component name
   */
  private generateClassName(name: string): string {
    return name
      .replace(/([A-Z])/g, '-$1')
      .toLowerCase()
      .replace(/^-/, '');
  }

  /**
   * Map prop types to Shopify setting types
   */
  private mapPropTypeToShopifyType(propType: string): string {
    const typeMap: Record<string, string> = {
      'string': 'text',
      'number': 'number',
      'boolean': 'checkbox',
      'Date': 'text',
      'any': 'text',
      'object': 'text',
      'array': 'text',
    };

    return typeMap[propType] || 'text';
  }

  /**
   * Convert camelCase to human readable string
   */
  private humanizeString(str: string): string {
    return str
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .trim();
  }

  /**
   * Validate generated schema
   */
  private validateSchema(schema: any): void {
    const errors: string[] = [];

    // Required fields
    if (!schema.name) {
      errors.push('Schema must have a name');
    }

    if (!schema.tag) {
      errors.push('Schema must have a tag');
    }

    // Validate settings
    if (schema.settings) {
      schema.settings.forEach((setting: any, index: number) => {
        if (!setting.id) {
          errors.push(`Setting at index ${index} must have an id`);
        }
        if (!setting.type) {
          errors.push(`Setting at index ${index} must have a type`);
        }
        if (!setting.label) {
          errors.push(`Setting at index ${index} must have a label`);
        }

        // Type-specific validation
        if (setting.type === 'select' && !setting.options) {
          errors.push(`Select setting '${setting.id}' must have options`);
        }
      });
    }

    // Validate blocks
    if (schema.blocks) {
      schema.blocks.forEach((block: any, index: number) => {
        if (!block.type) {
          errors.push(`Block at index ${index} must have a type`);
        }
        if (!block.name) {
          errors.push(`Block at index ${index} must have a name`);
        }
      });
    }

    // Validate presets
    if (schema.presets) {
      schema.presets.forEach((preset: any, index: number) => {
        if (!preset.name) {
          errors.push(`Preset at index ${index} must have a name`);
        }
      });
    }

    if (errors.length > 0) {
      throw new Error(`Schema validation failed: ${errors.join(', ')}`);
    }
  }

  /**
   * Generate schema for a specific Shopify template
   */
  generateTemplateSchema(components: ParsedComponent[], templateType: string): string {
    const templateComponents = components.filter(comp => {
      const schema = comp.schema;
      return !schema?.templates || schema.templates.includes(templateType);
    });

    const templateSchema = {
      name: `${templateType} Template`,
      sections: templateComponents
        .filter(comp => comp.schema?.category === 'section')
        .map(comp => comp.schema?.tag || this.generateTag(comp.name)),
      blocks: templateComponents
        .filter(comp => comp.schema?.category === 'block')
        .map(comp => comp.schema?.tag || this.generateTag(comp.name)),
    };

    return JSON.stringify(templateSchema, null, 2);
  }

  /**
   * Merge multiple schemas for theme-level configuration
   */
  mergeSchemas(components: ParsedComponent[]): any {
    const mergedSchema: any = {
      sections: {},
      blocks: {},
    };

    components.forEach(component => {
      const category = component.schema?.category || 'snippet';
      const tag = component.schema?.tag || this.generateTag(component.name);

      if (category === 'section') {
        mergedSchema.sections[tag] = component.schema;
      } else if (category === 'block') {
        mergedSchema.blocks[tag] = component.schema;
      }
    });

    return mergedSchema;
  }
}