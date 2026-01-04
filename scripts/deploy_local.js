const hre = require("hardhat");

async function main() {
    const Registry = await hre.ethers.getContractFactory("DigitalAssetRegistry");
    const registry = await Registry.deploy();

    await registry.waitForDeployment();

    console.log("DigitalAssetRegistry deployed to:", await registry.getAddress());
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
