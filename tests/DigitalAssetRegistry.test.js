const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("DigitalAssetRegistry", function () {
    let DigitalAssetRegistry;
    let registry;
    let owner;
    let addr1;
    let addr2;

    beforeEach(async function () {
        [owner, addr1, addr2] = await ethers.getSigners();
        DigitalAssetRegistry = await ethers.getContractFactory("DigitalAssetRegistry");
        registry = await DigitalAssetRegistry.deploy();
        // await registry.deployed(); // Not needed in newer ethers/hardhat versions usually, but strictly `registry.waitForDeployment()` is safer in v6
        // Since package.json has ethers ^6.16.0, we use waitForDeployment()
        await registry.waitForDeployment();
    });

    it("Should register an asset", async function () {
        await registry.connect(owner).registerAsset("Test Asset", "Description", 0, "QmHash");
        const asset = await registry.getAsset(1);
        expect(asset.name).to.equal("Test Asset");
        expect(asset.owner).to.equal(owner.address);
        expect(asset.exists).to.equal(true);
    });

    it("Should transfer ownership", async function () {
        await registry.connect(owner).registerAsset("Test Asset", "Description", 0, "QmHash");
        await registry.connect(owner).transferOwnership(1, addr1.address);
        const asset = await registry.getAsset(1);
        expect(asset.owner).to.equal(addr1.address);
    });

    it("Should grant access", async function () {
        await registry.connect(owner).registerAsset("Test Asset", "Description", 0, "QmHash");
        await registry.connect(owner).grantAccess(1, addr1.address, 30);
        const hasAccess = await registry.hasActiveAccess(1, addr1.address);
        expect(hasAccess).to.equal(true);
    });

    it("Should record usage", async function () {
        await registry.connect(owner).registerAsset("Test Asset", "Description", 0, "QmHash");
        await registry.connect(owner).recordUsage(1, "Testing Purpose");
        const history = await registry.getUsageHistory(1);
        expect(history.length).to.equal(1);
        expect(history[0].purpose).to.equal("Testing Purpose");
    });
});
