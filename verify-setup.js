#!/usr/bin/env node

/**
 * Comprehensive Project Verification and Setup Script
 * Checks all dependencies, files, and configurations
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function checkFileExists(filePath, description) {
  const exists = fs.existsSync(filePath);
  if (exists) {
    log(`✓ ${description}`, 'green');
  } else {
    log(`✗ ${description} - MISSING`, 'red');
  }
  return exists;
}

function checkDirectoryExists(dirPath, description) {
  const exists = fs.existsSync(dirPath) && fs.statSync(dirPath).isDirectory();
  if (exists) {
    log(`✓ ${description}`, 'green');
  } else {
    log(`✗ ${description} - MISSING`, 'red');
  }
  return exists;
}

function runCommand(command, description) {
  try {
    log(`\nRunning: ${description}...`, 'blue');
    execSync(command, { stdio: 'inherit' });
    log(`✓ ${description} completed`, 'green');
    return true;
  } catch (error) {
    log(`✗ ${description} failed`, 'red');
    return false;
  }
}

async function main() {
  log('\n╔══════════════════════════════════════════════════════════╗', 'blue');
  log('║  AI Misinformation Reviewer - Verification Script       ║', 'blue');
  log('╚══════════════════════════════════════════════════════════╝\n', 'blue');

  // Check Node.js version
  log('Checking Node.js version...', 'yellow');
  const nodeVersion = process.version;
  const majorVersion = parseInt(nodeVersion.split('.')[0].substring(1));
  if (majorVersion >= 16) {
    log(`✓ Node.js ${nodeVersion} (>= 16 required)`, 'green');
  } else {
    log(`✗ Node.js ${nodeVersion} - Version 16+ required`, 'red');
    process.exit(1);
  }

  // Check directory structure
  log('\n📁 Checking directory structure...', 'yellow');
  const dirs = [
    ['backend', 'Backend directory'],
    ['backend/src', 'Backend source directory'],
    ['backend/src/models', 'Backend models'],
    ['backend/src/controllers', 'Backend controllers'],
    ['backend/src/routes', 'Backend routes'],
    ['backend/src/services', 'Backend services'],
    ['backend/src/nlp', 'NLP modules'],
    ['backend/src/middleware', 'Middleware'],
    ['backend/src/utils', 'Backend utilities'],
    ['backend/src/config', 'Backend config'],
    ['backend/scripts', 'Backend scripts'],
    ['frontend', 'Frontend directory'],
    ['frontend/src', 'Frontend source directory'],
    ['frontend/src/pages', 'Frontend pages'],
    ['frontend/src/components', 'Frontend components'],
    ['frontend/src/redux', 'Redux store'],
    ['frontend/src/services', 'Frontend services'],
    ['config', 'Configuration directory'],
    ['docs', 'Documentation directory'],
  ];

  let dirChecksPassed = true;
  dirs.forEach(([dir, desc]) => {
    if (!checkDirectoryExists(dir, desc)) {
      dirChecksPassed = false;
    }
  });

  // Check critical files
  log('\n📄 Checking critical files...', 'yellow');
  const files = [
    ['backend/package.json', 'Backend package.json'],
    ['backend/.env', 'Backend environment file'],
    ['backend/src/app.js', 'Backend app.js'],
    ['frontend/package.json', 'Frontend package.json'],
    ['frontend/.env.local', 'Frontend environment file'],
    ['frontend/src/App.tsx', 'Frontend App.tsx'],
    ['frontend/src/main.tsx', 'Frontend main.tsx'],
    ['frontend/index.html', 'Frontend index.html'],
    ['package.json', 'Root package.json'],
    ['README.md', 'README documentation'],
    ['SETUP_GUIDE.md', 'Setup guide'],
  ];

  let fileChecksPassed = true;
  files.forEach(([file, desc]) => {
    if (!checkFileExists(file, desc)) {
      fileChecksPassed = false;
    }
  });

  // Check backend NLP files
  log('\n🤖 Checking NLP modules...', 'yellow');
  const nlpFiles = [
    ['backend/src/nlp/hybridClassifier.js', 'Hybrid Classifier'],
    ['backend/src/nlp/indicBertClassifier.js', 'IndicBERT Classifier'],
    ['backend/src/nlp/hateSpeechDetector.js', 'Hate Speech Detector'],
    ['backend/src/nlp/contentClassifier.js', 'Content Classifier'],
    ['backend/src/nlp/sentimentAnalyzer.js', 'Sentiment Analyzer'],
    ['backend/src/nlp/misinformationDetector.js', 'Misinformation Detector'],
    ['backend/src/nlp/textPreprocessor.js', 'Text Preprocessor'],
  ];

  nlpFiles.forEach(([file, desc]) => {
    if (!checkFileExists(file, desc)) {
      fileChecksPassed = false;
    }
  });

  // Check models
  log('\n📊 Checking database models...', 'yellow');
  const modelFiles = [
    ['backend/src/models/User.js', 'User model'],
    ['backend/src/models/Report.js', 'Report model'],
    ['backend/src/models/Classification.js', 'Classification model'],
    ['backend/src/models/AuditLog.js', 'AuditLog model'],
  ];

  modelFiles.forEach(([file, desc]) => {
    if (!checkFileExists(file, desc)) {
      fileChecksPassed = false;
    }
  });

  if (!dirChecksPassed || !fileChecksPassed) {
    log('\n⚠️  Some files or directories are missing!', 'red');
    log('Please ensure all project files are present.', 'yellow');
    process.exit(1);
  }

  log('\n✅ All files and directories verified!', 'green');

  // Check if dependencies are installed
  log('\n📦 Checking dependencies...', 'yellow');
  const hasRootDeps = fs.existsSync('node_modules');
  const hasBackendDeps = fs.existsSync('backend/node_modules');
  const hasFrontendDeps = fs.existsSync('frontend/node_modules');

  if (!hasRootDeps) log('⚠️  Root dependencies not installed', 'yellow');
  if (!hasBackendDeps) log('⚠️  Backend dependencies not installed', 'yellow');
  if (!hasFrontendDeps) log('⚠️  Frontend dependencies not installed', 'yellow');

  if (!hasRootDeps || !hasBackendDeps || !hasFrontendDeps) {
    log('\n📥 Installing dependencies...', 'blue');
    
    if (!hasRootDeps) {
      runCommand('npm install', 'Installing root dependencies');
    }
    
    if (!hasBackendDeps) {
      runCommand('cd backend && npm install', 'Installing backend dependencies');
    }
    
    if (!hasFrontendDeps) {
      runCommand('cd frontend && npm install', 'Installing frontend dependencies');
    }
  } else {
    log('✓ All dependencies already installed', 'green');
  }

  // Verification summary
  log('\n╔══════════════════════════════════════════════════════════╗', 'green');
  log('║               VERIFICATION COMPLETE!                     ║', 'green');
  log('╚══════════════════════════════════════════════════════════╝\n', 'green');

  log('📋 Next Steps:', 'blue');
  log('1. Ensure MongoDB is running: mongod', 'yellow');
  log('2. Seed the database: cd backend && npm run seed', 'yellow');
  log('3. Start the application: npm run dev', 'yellow');
  log('4. Access frontend: http://localhost:3000', 'yellow');
  log('5. Access backend: http://localhost:3001/api\n', 'yellow');

  log('📚 Documentation:', 'blue');
  log('- Quick Start: START_HERE.md', 'yellow');
  log('- Setup Guide: SETUP_GUIDE.md', 'yellow');
  log('- NLP Models: NLP_MODELS_UPGRADE.md', 'yellow');
  log('- Full Docs: README.md\n', 'yellow');

  log('🎉 Project is ready!', 'green');
}

main().catch(console.error);
