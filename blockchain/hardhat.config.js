require('hardhat/config');
require('hardhat-gas-reporter');

module.exports = {
  solidity: "0.8.26",
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
  gasReporter: {
    enabled: true,
    currency: "USD",
    gasPrice: 20,
  },
};