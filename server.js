// Serves the built frontend and forwards /rpc to the local Hardhat node, so the whole demo runs behind one port.
// Usage: npm run serve (after `npx hardhat node`, `npm run deploy` and `npm run build`).
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT || 8080);
const RPC = new URL(process.env.RPC_TARGET || "http://127.0.0.1:8545");
const ROOT = path.join(__dirname, "asset-registry-frontend", "build");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".txt": "text/plain", ".map": "application/json" };

http.createServer((req, res) => {
  if (req.url.startsWith("/rpc")) {
    if (req.method !== "POST") { res.writeHead(405); return res.end(); }
    const fwd = http.request({ hostname: RPC.hostname, port: RPC.port, path: "/", method: "POST",
      headers: { "content-type": "application/json" } }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
    fwd.on("error", () => { res.writeHead(502); res.end(JSON.stringify({ error: "Hardhat node not reachable" })); });
    return req.pipe(fwd);
  }
  const clean = path.normalize(decodeURIComponent(req.url.split("?")[0])).replace(/^(\.\.[/\\])+/, "");
  let file = path.join(ROOT, clean);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(ROOT, "index.html");
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log(`Digital Asset Registry on http://localhost:${PORT} (RPC -> ${RPC.href})`));
