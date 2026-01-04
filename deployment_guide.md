# How to Run the Digital Asset Registry Project

This project contains a Solidity smart contract and a React frontend. The following steps will guide you through setting up the local environment, deploying the contract, and running the application.

## Prerequisites

- Node.js installed.
- MetaMask extension installed in your browser.

## 1. Setup

We have already installed the necessary dependencies for you.

## 2. Start a Local Blockchain

Open a **new terminal** in the project root (`c:\Users\benam\OneDrive\Desktop\proj\proj`) and run:

```bash
npx hardhat node
```

This will start a local blockchain and print a list of 20 accounts with private keys. **Keep this terminal running.**

## 3. Deploy the Contract

Open a **second terminal** in the project root and run:

```bash
npx hardhat run scripts/deploy_local.js --network localhost
```

This will deploy the `DigitalAssetRegistry` contract to your local network.
**Copy the deployment address** from the output (e.g., `DigitalAssetRegistry deployed to: 0x5FbDB2315678...`).

## 4. Connect Frontend to Contract

1. Open `asset-registry-frontend/src/App.js`.
2. Locate line 5: `const CONTRACT_ADDRESS = "..."`.
3. Replace the address with the one you copied in Step 3.
4. Save the file.

## 5. Configure MetaMask

1. Open MetaMask and add a custom network:
   - **Network Name**: Localhost 8545
   - **RPC URL**: `http://127.0.0.1:8545`
   - **Chain ID**: `31337`
   - **Currency Symbol**: ETH
2. Import an Account:
   - Go back to the **first terminal** (where `npx hardhat node` is running).
   - Copy one of the **Private Keys** (e.g., for Account #0).
   - In MetaMask, click the account circle -> "Import Account" -> Paste the private key.

## 6. Run the Frontend

In the **second terminal**, run:

```bash
cd asset-registry-frontend
npm start
```

Your browser should open `http://localhost:3000`. Connect your MetaMask wallet (ensure you are on the 'Localhost 8545' network) and you can now register assets, transfer ownership, and track usage!

## Testing

To run the automated tests for the smart contract, run:

```bash
npx hardhat test tests/DigitalAssetRegistry.test.js
```
