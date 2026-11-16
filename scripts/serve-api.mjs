// Local-only multi-process host for Windows (PHP's built-in server has one worker there).
// Production uses nginx + PHP-FPM; this launcher does not replace that deployment.
import http from "node:http";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, openSync, closeSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = fileURLToPath(new URL("../", import.meta.url));
const portable = path.join(root, ".tools/php/php.exe");
const php = process.env.PHP_BINARY || (existsSync(portable) ? portable : "php");
const port = Number(process.env.API_PORT || 8000),
  workers = Number(process.env.API_WORKERS || 8);
if (!Number.isInteger(workers) || workers < 1 || workers > 24)
  throw new Error("API_WORKERS must be 1–24");
mkdirSync(path.join(root, "artifacts"), { recursive: true });
const log = openSync(path.join(root, "artifacts/local-api-server.log"), "a");
const children = [];
let stopping = false,
  index = 0;
function stop() {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1000).unref();
}
for (let i = 0; i < workers; i++) {
  const child = spawn(
    php,
    ["-S", `127.0.0.1:${port + 100 + i}`, "-t", "public", "public/index.php"],
    {
      cwd: path.join(root, "apps/api"),
      env: process.env,
      stdio: ["ignore", log, log],
      windowsHide: true,
    },
  );
  child.on("error", (error) => {
    console.error(error.message);
    stop();
  });
  child.on("exit", (code) => {
    if (!stopping) {
      console.error("PHP worker exited: " + code);
      stop();
    }
  });
  children.push(child);
}
closeSync(log);
const server = http.createServer((req, res) => {
  const target = port + 100 + (index++ % workers);
  const upstream = http.request(
    {
      hostname: "127.0.0.1",
      port: target,
      path: req.url,
      method: req.method,
      headers: req.headers,
      agent: false,
    },
    (response) => {
      res.writeHead(response.statusCode || 502, response.headers);
      response.pipe(res);
    },
  );
  upstream.on("error", () => {
    if (!res.headersSent)
      res.writeHead(503, { "Content-Type": "application/json" });
    res.end('{"code":"service_unavailable"}');
  });
  req.pipe(upstream);
  req.on("aborted", () => upstream.destroy());
});
server.listen(port, "127.0.0.1", () =>
  console.log(
    `Local Symfony API: http://127.0.0.1:${port}; PHP workers: ${workers}`,
  ),
);
server.on("error", (error) => {
  console.error(error.message);
  stop();
});
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
