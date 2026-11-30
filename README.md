# Digital Asset Registry DApp

## Demo

Register an asset, grant time-limited access and transfer ownership in an in-browser ledger, without connecting a wallet.

[Open the case study and interactive demo](https://portfolio-main-akram00000s-projects.vercel.app/work/asset-registry)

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

## Run it

One command starts a local Hardhat chain, deploys the contract (its address is written to the frontend automatically) and opens the dashboard:

```bash
npm install          # also installs the frontend
npm run demo         # chain on :8545, dashboard on http://localhost:3000
```

No wallet extension is needed: pick a **demo account** in the header (Hardhat's public development accounts, which only hold fake ETH on the local chain) and switch between them to try transfers and access grants. MetaMask still works: connect it to `http://127.0.0.1:8545` (chain id 31337).

Single port, as in production: `npx hardhat node`, then `npm run deploy && npm run build && npm run serve` (dashboard and `/rpc` proxy on http://localhost:8080). With Docker: `docker build -t asset-registry . && docker run -p 7860:7860 asset-registry`.

## Tests

```bash
npm test
```

Registration, ownership transfer (the asset now also leaves the previous owner's list), access grants with expiry and revocation, usage records and permission checks.
