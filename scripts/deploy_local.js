const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
  const Registry = await hre.ethers.getContractFactory("DigitalAssetRegistry");
  const registry = await Registry.deploy();
  await registry.waitForDeployment();
  const address = await registry.getAddress();
  const { chainId } = await hre.ethers.provider.getNetwork();

  // The frontend reads the address from this file, so no manual copy is needed after a deployment.
  const out = path.join(__dirname, "..", "asset-registry-frontend", "src", "contract.json");
  fs.writeFileSync(out, JSON.stringify({ address, network: hre.network.name, chainId: Number(chainId) }, null, 2) + "\n");
  console.log(`DigitalAssetRegistry deployed to: ${address} (chain ${chainId}); address written to ${path.relative(process.cwd(), out)}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
