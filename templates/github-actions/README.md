# GitHub Actions Templates

This directory contains GitHub Actions workflow templates for automating CI/CD with Horizon Bridge Lean.

## Available Templates

### 1. `ci.yml` - Continuous Integration
Comprehensive CI pipeline that runs on every push and pull request:

- **Linting & Formatting**: ESLint and Prettier checks
- **Type Checking**: TypeScript compilation validation
- **Testing**: Unit tests with coverage reporting
- **Build Verification**: Ensures CLI tool builds correctly
- **Integration Testing**: Tests CLI with sample projects
- **Security Scanning**: Checks for vulnerabilities and secrets
- **Compatibility Testing**: Multi-OS and Node.js version testing
- **Performance Testing**: Build time benchmarking

### 2. `deploy.yml` - Deployment Pipeline
Production-ready deployment workflow with environment management:

- **Build & Test**: Compiles theme and runs validation
- **Multi-Environment Support**: Development, staging, and production
- **Automatic Backups**: Creates theme backups before deployment
- **Shopify CLI Integration**: Uses official Shopify CLI for deployment
- **Manual Production Deployment**: Requires workflow dispatch for safety
- **Artifact Management**: Stores build outputs and backups

## Setup Instructions

### 1. Copy Templates to Your Repository
```bash
mkdir -p .github/workflows
cp templates/github-actions/*.yml .github/workflows/
```

### 2. Configure Repository Secrets
Add these secrets to your GitHub repository:

#### Required Secrets:
- `SHOPIFY_STORE`: Your Shopify store domain (e.g., `mystore.myshopify.com`)
- `SHOPIFY_PASSWORD`: Shopify private app password
- `SHOPIFY_CLI_THEME_TOKEN`: Shopify CLI theme access token

#### Optional Secrets:
- `SLACK_WEBHOOK_URL`: For deployment notifications

### 3. Configure Repository Variables
Add these variables to your GitHub repository:

#### Environment URLs (Optional):
- `SHOPIFY_DEVELOPMENT_URL`: Development theme preview URL
- `SHOPIFY_STAGING_URL`: Staging theme preview URL  
- `SHOPIFY_PRODUCTION_URL`: Production theme URL

#### Theme IDs (Optional):
- `DEVELOPMENT_THEME_ID`: Development theme ID
- `STAGING_THEME_ID`: Staging theme ID

### 4. Set Up Environments
Create GitHub environments for deployment protection:

1. Go to Settings → Environments in your repository
2. Create environments: `development`, `staging`, `production`
3. Configure protection rules (especially for production)

## Workflow Triggers

### CI Workflow (`ci.yml`)
- **Push**: Triggers on `main`, `develop`, `staging` branches
- **Pull Request**: Triggers on PRs to `main`, `develop`
- **Manual**: Can be triggered manually via GitHub Actions UI

### Deploy Workflow (`deploy.yml`)
- **Push to main**: Automatic deployment to development
- **Push to staging**: Automatic deployment to staging
- **Manual**: Production deployment requires manual trigger
- **Pull Request**: Runs build and test only

## Customization

### Modifying Node.js Version
Update the `NODE_VERSION` environment variable in both workflows:
```yaml
env:
  NODE_VERSION: '20.x'  # Change to your preferred version
```

### Adding Custom Tests
Add your test commands in the test job:
```yaml
- name: Run tests
  run: |
    npm test
    npm run test:integration
    # Add more test commands
```

### Environment-Specific Configuration
Customize deployment for different environments:
```yaml
# Development - auto-deploy
if: github.ref == 'refs/heads/main'

# Staging - auto-deploy from staging branch  
if: github.ref == 'refs/heads/staging'

# Production - manual only
if: github.event_name == 'workflow_dispatch'
```

### Adding Notifications
Add Slack, Discord, or other notifications:
```yaml
- name: Notify deployment
  run: |
    curl -X POST ${{ secrets.SLACK_WEBHOOK_URL }} \
      -d '{"text":"Deployment to production successful!"}'
```

## Security Best Practices

### 1. Secrets Management
- Never commit secrets to your repository
- Use GitHub repository secrets for sensitive data
- Rotate secrets regularly

### 2. Environment Protection
- Enable required reviewers for production environment
- Set deployment branch restrictions
- Use environment secrets for environment-specific values

### 3. Deployment Safety
- Always create backups before production deployment
- Use staging environment for testing
- Implement manual approval for production

## Troubleshooting

### Common Issues

#### 1. Shopify CLI Authentication Errors
```yaml
# Solution: Ensure SHOPIFY_CLI_THEME_TOKEN is set correctly
env:
  SHOPIFY_CLI_THEME_TOKEN: ${{ secrets.SHOPIFY_CLI_THEME_TOKEN }}
```

#### 2. Build Failures on Different OS
```yaml
# Solution: Ensure cross-platform compatibility
- name: Install dependencies
  run: npm ci
  # Use npm ci instead of npm install for consistency
```

#### 3. Theme Push Failures
```yaml
# Solution: Add force flag for overwriting themes
run: shopify theme push --force --theme=${{ vars.DEVELOPMENT_THEME_ID }}
```

### Debugging Workflows
1. Enable debug logging:
   ```yaml
   env:
     ACTIONS_STEP_DEBUG: true
   ```

2. Use workflow run logs to identify issues
3. Test locally before pushing workflow changes

## Advanced Features

### 1. Matrix Testing
Test multiple configurations simultaneously:
```yaml
strategy:
  matrix:
    node-version: ['16.x', '18.x', '20.x']
    os: [ubuntu-latest, windows-latest, macos-latest]
```

### 2. Conditional Deployments
Deploy based on conditions:
```yaml
if: |
  github.ref == 'refs/heads/main' && 
  contains(github.event.head_commit.message, '[deploy]')
```

### 3. Artifact Caching
Cache build artifacts between jobs:
```yaml
- name: Cache build
  uses: actions/cache@v3
  with:
    path: dist/
    key: build-${{ github.sha }}
```

## Support

For issues with these GitHub Actions templates:
1. Check the workflow run logs for specific error messages
2. Verify all secrets and variables are configured correctly
3. Test the CLI commands locally first
4. Review the Shopify CLI documentation for deployment issues

For more information about GitHub Actions, see the [official documentation](https://docs.github.com/en/actions).