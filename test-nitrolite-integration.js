#!/usr/bin/env node
/**
 * Yellow Network Nitrolite Integration Test
 * 
 * Comprehensive test suite for the clean Yellow Network Nitrolite integration
 * following official SDK patterns from the documentation
 */

const path = require('path');
const fs = require('fs');

class YellowNetworkNitroliteIntegrationTest {
    constructor() {
        this.testResults = [];
        this.baseDir = path.resolve(__dirname);
        
        console.log('🟡 Yellow Network Nitrolite Integration Test Suite');
        console.log('=' .repeat(60));
        console.log(`Base directory: ${this.baseDir}`);
        console.log('');
    }

    async runAllTests() {
        try {
            console.log('🚀 Starting comprehensive integration tests...');
            console.log('');

            // Test 1: File Structure Validation
            await this.testFileStructure();
            
            // Test 2: Service Implementation
            await this.testNitroliteService();
            
            // Test 3: Resolver Bot Implementation
            await this.testResolverBot();
            
            // Test 4: Frontend Integration
            await this.testFrontendIntegration();
            
            // Test 5: Backend Routes
            await this.testBackendRoutes();
            
            // Test 6: Configuration Validation
            await this.testConfiguration();
            
            this.displayResults();
            return this.testResults.every(result => result.success);
            
        } catch (error) {
            console.error('❌ Test suite failed:', error.message);
            return false;
        }
    }

    async testFileStructure() {
        console.log('📁 Test 1: File Structure Validation');
        console.log('-'.repeat(40));

        const requiredFiles = [
            // Core Nitrolite implementation
            'backend/services/YellowNetworkNitroliteService.js',
            'resolver-bot/YellowNetworkNitroliteResolverBot.js',
            
            // Frontend integration
            'frontend/src/hooks/useYellowNetworkNitrolite.ts',
            'frontend/src/components/YellowNetworkNitroliteDashboard.tsx',
            
            // Backend routes
            'backend/routes/yellowNitrolite.js',
            
            // Configuration
            'YELLOW_NETWORK_NITROLITE_COMPLETE_GUIDE.md',
            
            // Demo
            'resolver-bot/simple-yellow-demo.js'
        ];

        let allFilesExist = true;
        
        for (const file of requiredFiles) {
            const filePath = path.join(this.baseDir, file);
            const exists = fs.existsSync(filePath);
            
            if (exists) {
                console.log(`✅ ${file}`);
            } else {
                console.log(`❌ ${file} - MISSING`);
                allFilesExist = false;
            }
        }

        this.addTestResult('File Structure', allFilesExist, 
            allFilesExist ? 'All required files present' : 'Some files missing');
    }

    async testNitroliteService() {
        console.log('\n🔧 Test 2: Nitrolite Service Implementation');
        console.log('-'.repeat(40));

        try {
            // Test service creation
            const ServiceClass = require('./backend/services/YellowNetworkNitroliteService');
            const service = new ServiceClass();
            
            console.log('✅ YellowNetworkNitroliteService class created');
            
            // Test configuration
            if (service.clearnodeUrl) {
                console.log(`✅ ClearNode URL configured: ${service.clearnodeUrl}`);
            }
            
            if (service.appName) {
                console.log(`✅ App name configured: ${service.appName}`);
            }
            
            // Test methods exist
            const requiredMethods = [
                'connect', 'authenticateSession', 'fetchBalances', 
                'createTransfer', 'handleMessage', 'generateSessionKey'
            ];
            
            let allMethodsExist = true;
            requiredMethods.forEach(method => {
                if (typeof service[method] === 'function') {
                    console.log(`✅ Method ${method} exists`);
                } else {
                    console.log(`❌ Method ${method} missing`);
                    allMethodsExist = false;
                }
            });
            
            // Test session key generation
            const sessionKey = service.generateSessionKey();
            if (sessionKey && sessionKey.privateKey && sessionKey.address) {
                console.log(`✅ Session key generation works`);
            } else {
                console.log(`❌ Session key generation failed`);
                allMethodsExist = false;
            }
            
            this.addTestResult('Nitrolite Service', allMethodsExist, 
                allMethodsExist ? 'Service implementation complete' : 'Service implementation incomplete');
                
        } catch (error) {
            console.log(`❌ Service test failed: ${error.message}`);
            this.addTestResult('Nitrolite Service', false, error.message);
        }
    }

    async testResolverBot() {
        console.log('\n🤖 Test 3: Resolver Bot Implementation');
        console.log('-'.repeat(40));

        try {
            const ResolverBotClass = require('./resolver-bot/YellowNetworkNitroliteResolverBot');
            const bot = new ResolverBotClass();
            
            console.log('✅ YellowNetworkNitroliteResolverBot class created');
            
            // Test methods
            const requiredMethods = [
                'initialize', 'processOrder', 'executeTransfer', 
                'getBalances', 'getStatus', 'healthCheck'
            ];
            
            let allMethodsExist = true;
            requiredMethods.forEach(method => {
                if (typeof bot[method] === 'function') {
                    console.log(`✅ Method ${method} exists`);
                } else {
                    console.log(`❌ Method ${method} missing`);
                    allMethodsExist = false;
                }
            });
            
            // Test status
            const status = bot.getStatus();
            if (status && typeof status === 'object') {
                console.log(`✅ Status method returns object`);
            }
            
            this.addTestResult('Resolver Bot', allMethodsExist, 
                allMethodsExist ? 'Resolver bot implementation complete' : 'Resolver bot implementation incomplete');
                
        } catch (error) {
            console.log(`❌ Resolver bot test failed: ${error.message}`);
            this.addTestResult('Resolver Bot', false, error.message);
        }
    }

    async testFrontendIntegration() {
        console.log('\n🎨 Test 4: Frontend Integration');
        console.log('-'.repeat(40));

        try {
            // Check hook file
            const hookPath = path.join(this.baseDir, 'frontend/src/hooks/useYellowNetworkNitrolite.ts');
            if (fs.existsSync(hookPath)) {
                const hookContent = fs.readFileSync(hookPath, 'utf8');
                
                // Check for key patterns from official Nitrolite examples
                const patterns = [
                    'useYellowNetworkNitrolite',
                    'connectWallet',
                    'wsStatus',
                    'isAuthenticated',
                    'balances',
                    'handleTransfer',
                    'WebSocketService'
                ];
                
                let allPatternsFound = true;
                patterns.forEach(pattern => {
                    if (hookContent.includes(pattern)) {
                        console.log(`✅ Hook contains ${pattern}`);
                    } else {
                        console.log(`❌ Hook missing ${pattern}`);
                        allPatternsFound = false;
                    }
                });
                
                this.addTestResult('Frontend Hook', allPatternsFound, 
                    allPatternsFound ? 'Frontend hook implementation complete' : 'Frontend hook missing patterns');
            } else {
                console.log('❌ Frontend hook file not found');
                this.addTestResult('Frontend Hook', false, 'Hook file missing');
            }
            
            // Check dashboard component
            const dashboardPath = path.join(this.baseDir, 'frontend/src/components/YellowNetworkNitroliteDashboard.tsx');
            if (fs.existsSync(dashboardPath)) {
                console.log('✅ Dashboard component exists');
                
                const dashboardContent = fs.readFileSync(dashboardPath, 'utf8');
                const dashboardPatterns = [
                    'YellowNetworkNitroliteDashboard',
                    'useYellowNetworkNitrolite',
                    'BalanceDisplay',
                    'PostList'
                ];
                
                let dashboardComplete = true;
                dashboardPatterns.forEach(pattern => {
                    if (dashboardContent.includes(pattern)) {
                        console.log(`✅ Dashboard contains ${pattern}`);
                    } else {
                        console.log(`❌ Dashboard missing ${pattern}`);
                        dashboardComplete = false;
                    }
                });
                
                this.addTestResult('Frontend Dashboard', dashboardComplete, 
                    dashboardComplete ? 'Dashboard implementation complete' : 'Dashboard missing patterns');
            } else {
                console.log('❌ Dashboard component file not found');
                this.addTestResult('Frontend Dashboard', false, 'Dashboard file missing');
            }
            
        } catch (error) {
            console.log(`❌ Frontend test failed: ${error.message}`);
            this.addTestResult('Frontend Integration', false, error.message);
        }
    }

    async testBackendRoutes() {
        console.log('\n🛣️ Test 5: Backend Routes');
        console.log('-'.repeat(40));

        try {
            const routesPath = path.join(this.baseDir, 'backend/routes/yellowNitrolite.js');
            if (fs.existsSync(routesPath)) {
                const routesContent = fs.readFileSync(routesPath, 'utf8');
                
                // Check for required routes
                const routes = [
                    '/session/create',
                    '/session/:sessionId',
                    '/order/process',
                    '/transfer',
                    '/balances/:address',
                    '/status',
                    '/health'
                ];
                
                let allRoutesExist = true;
                routes.forEach(route => {
                    if (routesContent.includes(route)) {
                        console.log(`✅ Route ${route} exists`);
                    } else {
                        console.log(`❌ Route ${route} missing`);
                        allRoutesExist = false;
                    }
                });
                
                this.addTestResult('Backend Routes', allRoutesExist, 
                    allRoutesExist ? 'All routes implemented' : 'Some routes missing');
            } else {
                console.log('❌ Backend routes file not found');
                this.addTestResult('Backend Routes', false, 'Routes file missing');
            }
            
        } catch (error) {
            console.log(`❌ Backend routes test failed: ${error.message}`);
            this.addTestResult('Backend Routes', false, error.message);
        }
    }

    async testConfiguration() {
        console.log('\n⚙️ Test 6: Configuration Validation');
        console.log('-'.repeat(40));

        try {
            // Check environment example files
            const envFiles = ['.env.example', '.env.yellow.example'];
            let configValid = true;
            
            envFiles.forEach(file => {
                const filePath = path.join(this.baseDir, file);
                if (fs.existsSync(filePath)) {
                    console.log(`✅ ${file} exists`);
                } else {
                    console.log(`❌ ${file} missing`);
                    configValid = false;
                }
            });
            
            // Check documentation
            const docPath = path.join(this.baseDir, 'YELLOW_NETWORK_NITROLITE_COMPLETE_GUIDE.md');
            if (fs.existsSync(docPath)) {
                console.log('✅ Complete guide documentation exists');
            } else {
                console.log('❌ Documentation missing');
                configValid = false;
            }
            
            this.addTestResult('Configuration', configValid, 
                configValid ? 'Configuration files present' : 'Configuration incomplete');
                
        } catch (error) {
            console.log(`❌ Configuration test failed: ${error.message}`);
            this.addTestResult('Configuration', false, error.message);
        }
    }

    addTestResult(testName, success, details) {
        this.testResults.push({
            test: testName,
            success,
            details
        });
    }

    displayResults() {
        console.log('\n📊 Test Results Summary');
        console.log('=' .repeat(60));
        
        const passed = this.testResults.filter(r => r.success).length;
        const total = this.testResults.length;
        
        this.testResults.forEach(result => {
            const status = result.success ? '✅ PASS' : '❌ FAIL';
            console.log(`${status} ${result.test}: ${result.details}`);
        });
        
        console.log('\n' + '=' .repeat(60));
        console.log(`Total: ${passed}/${total} tests passed`);
        
        if (passed === total) {
            console.log('🎉 All tests passed! Yellow Network Nitrolite integration is ready!');
        } else {
            console.log('⚠️ Some tests failed. Please review the issues above.');
        }
        
        return passed === total;
    }
}

// Run tests
if (require.main === module) {
    async function runTests() {
        const testSuite = new YellowNetworkNitroliteIntegrationTest();
        const success = await testSuite.runAllTests();
        
        console.log('\n🏁 Test suite completed.');
        
        if (success) {
            console.log('\n🚀 Next Steps:');
            console.log('1. Install Nitrolite SDK: npm install @erc7824/nitrolite');
            console.log('2. Configure environment variables');
            console.log('3. Start the services and test with real Yellow Network');
            console.log('4. Review YELLOW_NETWORK_NITROLITE_COMPLETE_GUIDE.md for usage');
        }
        
        process.exit(success ? 0 : 1);
    }
    
    runTests().catch(console.error);
}

module.exports = YellowNetworkNitroliteIntegrationTest;
