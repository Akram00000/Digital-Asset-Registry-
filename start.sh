#!/bin/sh
# Container entry point: local chain, contract deployment, frontend build, then the web server on $PORT.
npx hardhat node --hostname 127.0.0.1 > /tmp/hardhat.log 2>&1 &
npx wait-on tcp:127.0.0.1:8545
npm run deploy
npm run build
exec node server.js
