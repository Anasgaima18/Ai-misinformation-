/**
 * Frontend Verification Script
 * Checks all frontend files and structure
 */

const fs = require('fs');
const path = require('path');

const FRONTEND_DIR = path.join(__dirname, 'frontend');

const requiredDirs = [
  'src',
  'src/components',
  'src/components/Dashboard',
  'src/components/Navigation',
  'src/components/ReportForm',
  'src/components/UserAuth',
  'src/pages',
  'src/pages/LandingPage',
  'src/pages/DashboardPage',
  'src/pages/ReportsPage',
  'src/pages/AnalyticsPage',
  'src/redux',
  'src/redux/slices',
  'src/services',
  'src/utils',
  'src/styles',
  'public',
];

const requiredFiles = [
  'package.json',
  '.env.local',
  'index.html',
  'vite.config.ts',
  'tsconfig.json',
  'tsconfig.node.json',
  'tailwind.config.js',
  'postcss.config.js',
  'src/App.tsx',
  'src/main.tsx',
  'src/index.css',
  'src/vite-env.d.ts',
  // Components
  'src/components/index.ts',
  'src/components/Dashboard/StatsCard.tsx',
  'src/components/Dashboard/RecentReportsList.tsx',
  'src/components/Dashboard/index.ts',
  'src/components/Navigation/Navbar.tsx',
  'src/components/Navigation/index.ts',
  'src/components/ReportForm/ReportForm.tsx',
  'src/components/ReportForm/index.ts',
  'src/components/UserAuth/LoginForm.tsx',
  'src/components/UserAuth/RegisterForm.tsx',
  'src/components/UserAuth/index.ts',
  // Pages
  'src/pages/LandingPage/LandingPage.tsx',
  'src/pages/DashboardPage/DashboardPage.tsx',
  'src/pages/ReportsPage/ReportsPage.tsx',
  'src/pages/AnalyticsPage/AnalyticsPage.tsx',
  // Redux
  'src/redux/store.ts',
  'src/redux/slices/authSlice.ts',
  'src/redux/slices/reportsSlice.ts',
  'src/redux/slices/classificationsSlice.ts',
  'src/redux/slices/analyticsSlice.ts',
  // Services
  'src/services/api.ts',
  'src/services/authService.ts',
  'src/services/reportsService.ts',
  'src/services/analyticsService.ts',
  // Utils
  'src/utils/index.ts',
  'src/utils/constants.ts',
  'src/utils/helpers.ts',
];

function log(message, type = 'info') {
  const colors = {
    success: '\x1b[32m',
    error: '\x1b[31m',
    warning: '\x1b[33m',
    info: '\x1b[36m',
    reset: '\x1b[0m',
  };
  const color = colors[type] || colors.info;
  console.log(`${color}${message}${colors.reset}`);
}

function checkDirectory(dirPath) {
  const fullPath = path.join(FRONTEND_DIR, dirPath);
  return fs.existsSync(fullPath) && fs.statSync(fullPath).isDirectory();
}

function checkFile(filePath) {
  const fullPath = path.join(FRONTEND_DIR, filePath);
  return fs.existsSync(fullPath) && fs.statSync(fullPath).isFile();
}

async function main() {
  console.log('\n╔════════════════════════════════════════════════════════╗');
  console.log('║  Frontend Verification Script                         ║');
  console.log('╚════════════════════════════════════════════════════════╝\n');

  let allPassed = true;

  // Check directories
  log('\n📁 Checking directory structure...', 'info');
  let dirCount = 0;
  for (const dir of requiredDirs) {
    if (checkDirectory(dir)) {
      log(`✓ ${dir}`, 'success');
      dirCount++;
    } else {
      log(`✗ ${dir} - MISSING`, 'error');
      allPassed = false;
    }
  }

  // Check files
  log('\n📄 Checking required files...', 'info');
  let fileCount = 0;
  for (const file of requiredFiles) {
    if (checkFile(file)) {
      log(`✓ ${file}`, 'success');
      fileCount++;
    } else {
      log(`✗ ${file} - MISSING`, 'error');
      allPassed = false;
    }
  }

  // Check node_modules
  log('\n📦 Checking dependencies...', 'info');
  const nodeModulesPath = path.join(FRONTEND_DIR, 'node_modules');
  if (fs.existsSync(nodeModulesPath)) {
    log('✓ node_modules directory exists', 'success');
    
    // Check package.json
    const packageJsonPath = path.join(FRONTEND_DIR, 'package.json');
    if (fs.existsSync(packageJsonPath)) {
      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
      const depCount = Object.keys(packageJson.dependencies || {}).length;
      const devDepCount = Object.keys(packageJson.devDependencies || {}).length;
      log(`✓ ${depCount} dependencies defined`, 'success');
      log(`✓ ${devDepCount} devDependencies defined`, 'success');
    }
  } else {
    log('✗ node_modules not found - run npm install', 'error');
    allPassed = false;
  }

  // Summary
  console.log('\n╔════════════════════════════════════════════════════════╗');
  if (allPassed) {
    console.log('║           FRONTEND VERIFICATION PASSED! ✓              ║');
  } else {
    console.log('║           FRONTEND VERIFICATION FAILED! ✗              ║');
  }
  console.log('╚════════════════════════════════════════════════════════╝\n');

  log(`📊 Summary:`, 'info');
  log(`   Directories: ${dirCount}/${requiredDirs.length}`, dirCount === requiredDirs.length ? 'success' : 'error');
  log(`   Files: ${fileCount}/${requiredFiles.length}`, fileCount === requiredFiles.length ? 'success' : 'error');

  if (allPassed) {
    log('\n📋 Next Steps:', 'info');
    log('   1. Build: npm run build', 'info');
    log('   2. Start dev server: npm run dev', 'info');
    log('   3. Access: http://localhost:3000', 'info');
  }

  process.exit(allPassed ? 0 : 1);
}

main().catch((error) => {
  console.error('Verification error:', error);
  process.exit(1);
});
