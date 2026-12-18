const hre = require("hardhat");

async function main() {
  console.log("Deploying SupplyChain contract...");

  // Get the contract factory
  const SupplyChain = await hre.ethers.getContractFactory("SupplyChain");

  // Deploy the contract
  const supplyChain = await SupplyChain.deploy();
  await supplyChain.waitForDeployment();

  const address = await supplyChain.getAddress();

  console.log("SupplyChain deployed to:", address);
  console.log("Owner:", await supplyChain.owner());
  console.log("Contract deployed successfully!");

  // Verify the deployment
  console.log("\nVerifying deployment...");
  console.log("Total materials:", (await supplyChain.totalMaterials()).toString());

  return address;
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });