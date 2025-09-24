// Quick check of available Nitrolite SDK functions
const nitrolite = require('@erc7824/nitrolite');

console.log('🔍 Available Nitrolite SDK functions:');
console.log('=====================================');

const functions = Object.keys(nitrolite);
functions.forEach((func, index) => {
  console.log(`${index + 1}. ${func}`);
});

console.log('\n🔍 Looking for RPC response parsing functions:');
const rpcFunctions = functions.filter(f => f.toLowerCase().includes('rpc') || f.toLowerCase().includes('parse'));
rpcFunctions.forEach(func => {
  console.log(`- ${func}`);
});

console.log('\n🔍 Looking for message-related functions:');
const messageFunctions = functions.filter(f => f.toLowerCase().includes('message') || f.toLowerCase().includes('session'));
messageFunctions.forEach(func => {
  console.log(`- ${func}`);
});
