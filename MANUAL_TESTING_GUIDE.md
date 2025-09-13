# Manual Testing Guide - Phase 3 & 4

## Prerequisites

Before starting the tests, ensure you have:
- Node.js 18+ installed
- The Horizon Bridge Lean CLI built (`npm run build` in the main project)
- A test project directory (we'll use `/Users/rob/hzb-testing/test-project-1`)

## Test Suite 1: Development Server Functionality

### Test 1.1: Basic Development Server Startup
```bash
cd /Users/rob/hzb-testing/test-project-1
/Users/rob/dev-rob/horizon_bridge_lean/dist/cli/index.js dev --help
```

**Expected Output:**
- Command help displayed with all options
- Port, host, source, output options shown

### Test 1.2: Development Server Launch
```bash
cd /Users/rob/hzb-testing/test-project-1
/Users/rob/dev-rob/horizon_bridge_lean/dist/cli/index.js dev --no-open --verbose
```

**Expected Results:**
1. ✅ Server starts on http://localhost:3000
2. ✅ File watcher monitors src/ directory
3. ✅ Shows "File watcher ready and watching for changes"
4. ✅ Displays server URL and directory paths
5. ✅ Initial compilation triggered (processes 3 files)

**Manual Verification:**
- Open browser to http://localhost:3000
- Should see development preview page
- Status should show "Connected"
- Console should show connection logs

### Test 1.3: Hot Reload Testing
With the dev server running from Test 1.2:

```bash
# In another terminal:
cd /Users/rob/hzb-testing/test-project-1
echo "/* Updated styles */" >> src/components/ProductCard.jsx
```

**Expected Results:**
1. ✅ File change detected immediately
2. ✅ "Processing X file change(s)" message
3. ✅ Compilation starts automatically
4. ✅ "Compilation successful" message
5. ✅ Browser page refreshes automatically

### Test 1.4: Multiple File Changes
```bash
# Edit multiple files quickly
echo "// Update 1" >> src/sections/hero.jsx
sleep 1
echo "// Update 2" >> src/components/AdvancedComponent.jsx
```

**Expected Results:**
1. ✅ Debounced compilation (waits for changes to settle)
2. ✅ Processes multiple files in single compilation
3. ✅ Efficient batching of changes

### Test 1.5: Error Handling
```bash
# Introduce a syntax error
echo "const invalid = {" >> src/components/ProductCard.jsx
```

**Expected Results:**
1. ✅ Compilation error detected
2. ✅ Error displayed in console
3. ✅ Server continues running
4. ✅ Browser shows error status

**Cleanup:**
```bash
# Fix the syntax error
git checkout -- src/components/ProductCard.jsx
```

### Test 1.6: Custom Port and Host
```bash
# Stop previous server (Ctrl+C), then:
/Users/rob/dev-rob/horizon_bridge_lean/dist/cli/index.js dev --port 3001 --host 127.0.0.1 --no-open
```

**Expected Results:**
1. ✅ Server starts on http://127.0.0.1:3001
2. ✅ All functionality works on custom port

## Test Suite 2: Build System Validation

### Test 2.1: Standard Build
```bash
cd /Users/rob/hzb-testing/test-project-1
/Users/rob/dev-rob/horizon_bridge_lean/dist/cli/index.js build --verbose
```

**Expected Results:**
1. ✅ "Starting theme compilation..." message
2. ✅ "Found 3 component files" 
3. ✅ Components parsed successfully
4. ✅ Liquid templates generated
5. ✅ Assets copied
6. ✅ "Build completed successfully!" message

### Test 2.2: Output Structure Validation
```bash
find dist -type f | sort
```

**Expected Output Structure:**
```
dist/assets/css/theme.css
dist/config/settings_schema.json
dist/sections/hero-section.liquid
dist/snippets/advanced-component.liquid
dist/templates/index.liquid
dist/templates/product.liquid
```

### Test 2.3: Generated File Content Validation
```bash
# Check Liquid template content
cat dist/sections/hero-section.liquid | head -10

# Check schema content  
cat dist/config/settings_schema.json

# Check theme CSS
cat dist/assets/css/theme.css | head -5
```

**Expected Results:**
1. ✅ Liquid templates contain valid Shopify Liquid syntax
2. ✅ Schema JSON is valid JSON format
3. ✅ CSS assets copied correctly

### Test 2.4: Build with Different Options
```bash
# Build with custom directories
/Users/rob/dev-rob/horizon_bridge_lean/dist/cli/index.js build --src src --output dist-custom --verbose
```

**Expected Results:**
1. ✅ Build uses custom output directory
2. ✅ Files generated in dist-custom/
3. ✅ Same structure as standard build

## Test Suite 3: Deployment Command Testing

### Test 3.1: Deploy Command Help
```bash
/Users/rob/dev-rob/horizon_bridge_lean/dist/cli/index.js deploy --help
```

**Expected Output:**
- Complete command documentation
- Environment options (development, staging, production)
- Backup options
- Build options

### Test 3.2: Deploy Validation (Without Shopify CLI)
```bash
/Users/rob/dev-rob/horizon_bridge_lean/dist/cli/index.js deploy --no-build --verbose
```

**Expected Results:**
1. ✅ "Starting Shopify theme deployment..." message
2. ✅ Configuration loaded
3. ❌ Should fail with "Shopify CLI not found" error
4. ✅ Proper error message about installing Shopify CLI

### Test 3.3: Deploy with Build
```bash
/Users/rob/dev-rob/horizon_bridge_lean/dist/cli/index.js deploy --environment development --verbose
```

**Expected Results:**
1. ✅ "Building theme..." message appears
2. ✅ Build completes successfully
3. ✅ Attempts Shopify CLI deployment
4. ❌ Fails at Shopify CLI step (expected without setup)

## Test Suite 4: CLI Integration and Configuration

### Test 4.1: Main CLI Help
```bash
/Users/rob/dev-rob/horizon_bridge_lean/dist/cli/index.js --help
```

**Expected Output:**
- All commands listed (init, config, build, dev, deploy)
- Version information
- Global options

### Test 4.2: Configuration Loading
```bash
# Check if config loads properly
cat horizon.config.js

# Test build with config
/Users/rob/dev-rob/horizon_bridge_lean/dist/cli/index.js build
```

**Expected Results:**
1. ✅ Configuration file exists and loads
2. ✅ Build uses configuration values
3. ✅ No configuration errors

### Test 4.3: Error Handling
```bash
# Test with missing source directory
/Users/rob/dev-rob/horizon_bridge_lean/dist/cli/index.js build --src nonexistent
```

**Expected Results:**
1. ✅ Clear error message about missing directory
2. ✅ Graceful failure without crash

## Test Suite 5: File Watching Edge Cases

### Test 5.1: Large File Changes
```bash
# Start dev server in background
/Users/rob/dev-rob/horizon_bridge_lean/dist/cli/index.js dev --no-open > dev-test.log 2>&1 &
DEV_PID=$!

# Make rapid changes
for i in {1..5}; do
  echo "// Change $i" >> src/components/ProductCard.jsx
  sleep 0.1
done

# Wait for processing
sleep 3

# Check logs
tail -20 dev-test.log

# Cleanup
kill $DEV_PID
```

**Expected Results:**
1. ✅ Debouncing works (doesn't trigger 5 separate compilations)
2. ✅ Final compilation includes all changes
3. ✅ No memory leaks or crashes

### Test 5.2: File Deletion and Recreation
```bash
# Start dev server
/Users/rob/dev-rob/horizon_bridge_lean/dist/cli/index.js dev --no-open &
DEV_PID=$!

# Test file deletion
mv src/components/ProductCard.jsx src/components/ProductCard.jsx.backup
sleep 2

# Recreate file
mv src/components/ProductCard.jsx.backup src/components/ProductCard.jsx
sleep 2

# Cleanup
kill $DEV_PID
```

**Expected Results:**
1. ✅ File deletion detected
2. ✅ File recreation triggers recompilation
3. ✅ No errors or crashes

## Test Suite 6: Performance and Stability

### Test 6.1: Long-Running Dev Server
```bash
# Start server and let it run
/Users/rob/dev-rob/horizon_bridge_lean/dist/cli/index.js dev --no-open --verbose &
DEV_PID=$!

# Make periodic changes
for i in {1..10}; do
  echo "// Performance test $i $(date)" >> src/components/ProductCard.jsx
  sleep 5
done

# Check memory usage
ps aux | grep node

# Cleanup
kill $DEV_PID
git checkout -- src/components/ProductCard.jsx
```

**Expected Results:**
1. ✅ Server runs continuously without issues
2. ✅ Memory usage stays reasonable
3. ✅ All compilations complete successfully

### Test 6.2: Concurrent Operations
```bash
# Test multiple operations simultaneously
/Users/rob/dev-rob/horizon_bridge_lean/dist/cli/index.js build --verbose &
BUILD_PID=$!

/Users/rob/dev-rob/horizon_bridge_lean/dist/cli/index.js dev --no-open --port 3002 &
DEV_PID=$!

# Wait for both to complete/start
sleep 5

# Cleanup
kill $DEV_PID 2>/dev/null || true
wait $BUILD_PID
```

**Expected Results:**
1. ✅ Build completes successfully
2. ✅ Dev server starts on different port
3. ✅ No conflicts between operations

## Test Suite 7: GitHub Actions Templates

### Test 7.1: Template Structure Validation
```bash
# Check if templates exist
ls -la /Users/rob/dev-rob/horizon_bridge_lean/templates/github-actions/

# Validate YAML syntax
cd /Users/rob/dev-rob/horizon_bridge_lean
python3 -c "import yaml; yaml.safe_load(open('templates/github-actions/ci.yml'))" && echo "CI YAML valid"
python3 -c "import yaml; yaml.safe_load(open('templates/github-actions/deploy.yml'))" && echo "Deploy YAML valid"
```

**Expected Results:**
1. ✅ All template files present
2. ✅ YAML syntax validation passes
3. ✅ Documentation file exists

### Test 7.2: Template Content Review
```bash
# Review CI template
grep -n "jobs:" /Users/rob/dev-rob/horizon_bridge_lean/templates/github-actions/ci.yml

# Review deploy template  
grep -n "environment:" /Users/rob/dev-rob/horizon_bridge_lean/templates/github-actions/deploy.yml
```

**Expected Results:**
1. ✅ Multiple jobs defined in CI template
2. ✅ Environment configurations in deploy template
3. ✅ Proper job dependencies

## 🎯 Success Criteria

### All Tests Should Show:

#### ✅ **Development Server**
- Starts without errors
- File watching works correctly
- Hot reload triggers compilation
- WebSocket connections established
- Browser refresh on changes

#### ✅ **Build System**
- Compiles JSX to Liquid templates
- Generates proper theme structure
- Handles errors gracefully
- Processes assets correctly

#### ✅ **Deployment Integration**
- Command interface functional
- Shopify CLI integration ready
- Environment handling correct
- Backup functionality implemented

#### ✅ **Stability & Performance**
- No memory leaks
- Handles rapid changes
- Graceful error recovery
- Efficient file processing

## 🚨 Failure Indicators

Watch for these issues:
- Server crashes or hangs
- File changes not detected
- Compilation errors not handled
- Memory usage growing continuously
- WebSocket connections failing
- Invalid generated Liquid templates

## 📊 Test Results Template

Copy this template to track your results:

```
## Test Results

### Development Server Tests
- [ ] Test 1.1: Basic startup - PASS/FAIL
- [ ] Test 1.2: Server launch - PASS/FAIL  
- [ ] Test 1.3: Hot reload - PASS/FAIL
- [ ] Test 1.4: Multiple changes - PASS/FAIL
- [ ] Test 1.5: Error handling - PASS/FAIL
- [ ] Test 1.6: Custom port - PASS/FAIL

### Build System Tests
- [ ] Test 2.1: Standard build - PASS/FAIL
- [ ] Test 2.2: Output structure - PASS/FAIL
- [ ] Test 2.3: Content validation - PASS/FAIL
- [ ] Test 2.4: Custom options - PASS/FAIL

### Deployment Tests
- [ ] Test 3.1: Deploy help - PASS/FAIL
- [ ] Test 3.2: Deploy validation - PASS/FAIL
- [ ] Test 3.3: Deploy with build - PASS/FAIL

### CLI Integration Tests
- [ ] Test 4.1: Main help - PASS/FAIL
- [ ] Test 4.2: Configuration - PASS/FAIL
- [ ] Test 4.3: Error handling - PASS/FAIL

### File Watching Tests
- [ ] Test 5.1: Large changes - PASS/FAIL
- [ ] Test 5.2: File deletion - PASS/FAIL

### Performance Tests
- [ ] Test 6.1: Long-running - PASS/FAIL
- [ ] Test 6.2: Concurrent ops - PASS/FAIL

### Template Tests
- [ ] Test 7.1: Structure - PASS/FAIL
- [ ] Test 7.2: Content - PASS/FAIL

**Overall Result: PASS/FAIL**
```

Run through each test systematically and report any failures for investigation!