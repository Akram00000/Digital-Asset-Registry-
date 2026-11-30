# Self-contained demo: a private Hardhat chain, the registry contract and the React dashboard behind one port.
# The chain resets when the container restarts.
FROM node:20-slim
WORKDIR /app
ENV PORT=7860 CI=false
COPY package*.json ./
COPY asset-registry-frontend/package*.json asset-registry-frontend/
RUN npm ci --ignore-scripts && npm --prefix asset-registry-frontend ci
COPY . .
RUN npx hardhat compile
EXPOSE 7860
CMD ["sh", "start.sh"]
