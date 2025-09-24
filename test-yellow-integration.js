#!/usr/bin/env node

/**
 * Yellow Network Integration Test Script
 * 
 * This script validates the Yellow Network integration
 * by testing key components and configurations.
 */

const fs = require('fs');
const path = require('path');

console.log('🟡 Testing Yellow Network Integration');
console.log('=====================================\n');

// Colors for output
const colors = {
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    reset: '\x1b[0m'
};

function success(msg) {
    console.log(`${colors.green}✅ ${msg}${colors.reset}`);
}

function error(msg) {
    console.log(`${colors.red}❌ ${msg}${colors.reset}`);
}

function warning(msg) {
    console.log(`${colors.yellow}⚠️  ${msg}${colors.reset}`);
}

function info(msg) {
    console.log(`${colors.blue}ℹ️  ${msg}${colors.reset}`);
}

let testsPassed = 0;
let testsFailed = 0;

function runTest(testName, testFunction) {
    try {
        console.log(`\n🧪 Testing: ${testName}`);
        const result = testFunction();
        if (result) {
            success(`${testName} - PASSED`);
            testsPassed++;
        } else {
            error(`${testName} - FAILED`);
            testsFailed++;
        }
    } catch (err) {
        error(`${testName} - ERROR: ${err.message}`);
        testsFailed++;
    }
}

// Test 1: Check if required files exist
runTest('Required Files Exist', () => {
    const requiredFiles = [
        'backend/services/YellowNetworkService.js',
        'backend/routes/yellow.js',
        'backend/package.json',
        'frontend/src/hooks/useYellowNetwork.ts',
        'frontend/package.json',
        'setup-yellow-integration.sh'
    ];

    let allFilesExist = true;
    
    requiredFiles.forEach(file => {
        if (fs.existsSync(file)) {
            info(`Found: ${file}`);
        } else {
            error(`Missing: ${file}`);
            allFilesExist = false;
        }
    });

    return allFilesExist;
});

// Test 2: Check backend package.json dependencies
runTest('Backend Dependencies', () => {
    const packagePath = 'backend/package.json';
    if (!fs.existsSync(packagePath)) {
        error('Backend package.json not found');
        return false;
    }

    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    const requiredDeps = [
        '@erc7824/nitrolite',
        'ethers',
        'winston',
        'ws',
        'express'
    ];

    let allDepsPresent = true;
    requiredDeps.forEach(dep => {
        if (packageJson.dependencies && packageJson.dependencies[dep]) {
            info(`Backend dependency found: ${dep}@${packageJson.dependencies[dep]}`);
        } else {
            error(`Missing backend dependency: ${dep}`);
            allDepsPresent = false;
        }
    });

    return allDepsPresent;
});

// Test 3: Check frontend package.json dependencies
runTest('Frontend Dependencies', () => {
    const packagePath = 'frontend/package.json';
    if (!fs.existsSync(packagePath)) {
        error('Frontend package.json not found');
        return false;
    }

    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    const requiredDeps = [
        '@erc7824/nitrolite',
        'wagmi',
        'viem',
        'react',
        'next'
    ];

    let allDepsPresent = true;
    requiredDeps.forEach(dep => {
        if (packageJson.dependencies && packageJson.dependencies[dep]) {
            info(`Frontend dependency found: ${dep}@${packageJson.dependencies[dep]}`);
        } else {
            error(`Missing frontend dependency: ${dep}`);
            allDepsPresent = false;
        }
    });

    return allDepsPresent;
});

// Test 4: Check YellowNetworkService implementation
runTest('YellowNetworkService Implementation', () => {
    const servicePath = 'backend/services/YellowNetworkService.js';
    if (!fs.existsSync(servicePath)) {
        error('YellowNetworkService.js not found');
        return false;
    }

    const serviceContent = fs.readFileSync(servicePath, 'utf8');
    const requiredMethods = [
        'initialize',
        'connectToClearNode',
        'authenticateWithClearNode',
        'createOrderSession',
        'processInstantPayment',
        'getUnifiedBalance',
        'disconnect'
    ];

    let allMethodsPresent = true;
    requiredMethods.forEach(method => {
        if (serviceContent.includes(`async ${method}(`) || serviceContent.includes(`${method}(`)) {
            info(`Method found: ${method}`);
        } else {
            error(`Missing method: ${method}`);
            allMethodsPresent = false;
        }
    });

    // Check for Nitrolite SDK imports
    const requiredImports = [
        'createAppSessionMessage',
        'parseAnyRPCResponse',
        'createECDSAMessageSigner',
        'createEIP712AuthMessageSigner'
    ];

    requiredImports.forEach(importName => {
        if (serviceContent.includes(importName)) {
            info(`Import found: ${importName}`);
        } else {
            warning(`Import not found: ${importName}`);
        }
    });

    return allMethodsPresent;
});

// Test 5: Check API Routes implementation
runTest('API Routes Implementation', () => {
    const routesPath = 'backend/routes/yellow.js';
    if (!fs.existsSync(routesPath)) {
        error('yellow.js routes not found');
        return false;
    }

    const routesContent = fs.readFileSync(routesPath, 'utf8');
    const requiredRoutes = [
        "router.post('/initialize'",
        "router.get('/status/:userAddress'",
        "router.post('/session/create'",
        "router.post('/payment/instant'",
        "router.get('/balance/:userAddress'",
        "router.post('/disconnect'"
    ];

    let allRoutesPresent = true;
    requiredRoutes.forEach(route => {
        if (routesContent.includes(route)) {
            info(`Route found: ${route}`);
        } else {
            error(`Missing route: ${route}`);
            allRoutesPresent = false;
        }
    });

    return allRoutesPresent;
});

// Test 6: Check Frontend Hook implementation
runTest('Frontend Hook Implementation', () => {
    const hookPath = 'frontend/src/hooks/useYellowNetwork.ts';
    if (!fs.existsSync(hookPath)) {
        error('useYellowNetwork.ts hook not found');
        return false;
    }

    const hookContent = fs.readFileSync(hookPath, 'utf8');
    const requiredFunctions = [
        'connect',
        'disconnect',
        'createOrderSession',
        'processInstantPayment',
        'getUnifiedBalance'
    ];

    let allFunctionsPresent = true;
    requiredFunctions.forEach(func => {
        if (hookContent.includes(`const ${func} = useCallback`) || hookContent.includes(`${func}:`)) {
            info(`Function found: ${func}`);
        } else {
            error(`Missing function: ${func}`);
            allFunctionsPresent = false;
        }
    });

    // Check for required imports
    if (hookContent.includes("from '@erc7824/nitrolite'")) {
        info('Nitrolite SDK import found');
    } else {
        error('Missing Nitrolite SDK import');
        allFunctionsPresent = false;
    }

    if (hookContent.includes("from 'wagmi'")) {
        info('Wagmi import found');
    } else {
        error('Missing Wagmi import');
        allFunctionsPresent = false;
    }

    return allFunctionsPresent;
});

// Test 7: Check environment configuration files
runTest('Environment Configuration', () => {
    const envFiles = [
        'backend/env.example',
        'frontend/env.example'
    ];

    let allEnvFilesPresent = true;
    envFiles.forEach(file => {
        if (fs.existsSync(file)) {
            info(`Environment file found: ${file}`);
            
            // Check for required Yellow Network variables
            const content = fs.readFileSync(file, 'utf8');
            const requiredVars = [
                'YELLOW_CLEARNODE_URL',
                'PARTICIPANT_ADDRESS',
                'APPLICATION_ADDRESS'
            ];

            requiredVars.forEach(variable => {
                if (content.includes(variable)) {
                    info(`Environment variable found: ${variable}`);
                } else {
                    warning(`Missing environment variable: ${variable}`);
                }
            });
        } else {
            error(`Missing environment file: ${file}`);
            allEnvFilesPresent = false;
        }
    });

    return allEnvFilesPresent;
});

// Test 8: Check setup script
runTest('Setup Script', () => {
    const setupScript = 'setup-yellow-integration.sh';
    if (!fs.existsSync(setupScript)) {
        error('Setup script not found');
        return false;
    }

    const stats = fs.statSync(setupScript);
    const isExecutable = stats.mode & parseInt('111', 8);
    
    if (isExecutable) {
        info('Setup script is executable');
    } else {
        warning('Setup script is not executable (run: chmod +x setup-yellow-integration.sh)');
    }

    const scriptContent = fs.readFileSync(setupScript, 'utf8');
    if (scriptContent.includes('npm install') && scriptContent.includes('Yellow Network')) {
        info('Setup script contains required installation steps');
        return true;
    } else {
        error('Setup script missing required content');
        return false;
    }
});

// Final Results
console.log('\n🏁 Test Results');
console.log('================');
console.log(`${colors.green}✅ Tests Passed: ${testsPassed}${colors.reset}`);
console.log(`${colors.red}❌ Tests Failed: ${testsFailed}${colors.reset}`);

if (testsFailed === 0) {
    console.log(`\n${colors.green}🎉 All tests passed! Yellow Network integration is ready.${colors.reset}`);
    console.log(`\n${colors.blue}Next Steps:${colors.reset}`);
    console.log('1. Run: ./setup-yellow-integration.sh');
    console.log('2. Configure environment variables');
    console.log('3. Start the services');
    console.log('4. Test with real transactions');
} else {
    console.log(`\n${colors.red}⚠️  Some tests failed. Please fix the issues above.${colors.reset}`);
    process.exit(1);
}

console.log(`\n${colors.yellow}🟡 Yellow Network Integration Test Complete!${colors.reset}\n`);
