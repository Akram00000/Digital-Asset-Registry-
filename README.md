# Digital Asset Registry DApp

## Demo

Inspect sample registration, access, and ownership receipts without connecting a wallet.

[Open the demo on GitHub Pages](https://akram00000.github.io/project-demos/?project=asset-registry) · [Portfolio demo](https://portfolio-main-akram00000s-projects.vercel.app/demos/index.html?project=asset-registry)

## Project Overview
The **Digital Asset Registry** is a decentralized application (DApp) designed to manage the ownership and accountability of digital assets. Whether it's AI datasets, research models, or student projects, this DApp allows creators to register their work on the blockchain, granting them immutable proof of ownership.

## Key Features
-   **Asset Registration**: Register digital assets with metadata (Name, Description, Type, IPFS Hash) on the blockchain.
-   **Ownership Transfer**: Securely transfer asset ownership to other users.
-   **Access Control**: Grant time-based access to specific users.
-   **Accountability & Usage Tracking**: Record purpose of usage for assets, creating a transparent audit trail.
-   **Visual Dashboard**: A modern React-based user interface to manage assets easily.

## Technology Stack
-   **Smart Contract**: Solidity (Ethereum)
-   **Frontend**: React.js, TailwindCSS, Ethers.js
-   **Development Framework**: Hardhat

## Getting Started

### Prerequisites
-   Node.js (v14+)
-   MetaMask Browser Extension

### Installation & Setup

1.  **Start Local Blockchain**
    ```bash
    npx hardhat node
    ```
    *Keep this terminal running.*

2.  **Deploy Smart Contract**
    Open a new terminal and run:
    ```bash
    npx hardhat run scripts/deploy_local.js --network localhost
    ```
    *Copy the deployed contract address.*

3.  **Configure Frontend**
    -   Open `asset-registry-frontend/src/App.js`.
    -   Update `CONTRACT_ADDRESS` with your new deployment address.

4.  **Launch Application**
    ```bash
    cd asset-registry-frontend
    npm start
    ```
    Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

## Testing
To run the automated smart contract tests:
```bash
npx hardhat test tests/DigitalAssetRegistry.test.js
```
