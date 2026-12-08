import net from "node:net";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(__dirname, "..", "frontend");

function checkPortFree(host, port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(300);
    socket.once("connect", () => {
      socket.destroy();
      resolve(false);
    });
    socket.once("timeout", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => {
      socket.destroy();
      resolve(true);
    });
    socket.connect(port, host);
  });
}

async function findFreePort(host, startPort, maxAttempts = 20) {
  for (let offset = 0; offset < maxAttempts; offset += 1) {
    const candidate = startPort + offset;
    if (await checkPortFree(host, candidate)) {
      return candidate;
    }
  }
  throw new Error(`No free port found starting at ${startPort}`);
}

const host = process.env.VITE_HOST || "127.0.0.1";
const desiredPort = Number(process.env.VITE_PORT || 5173);
const selectedPort = await findFreePort(host, desiredPort);

if (selectedPort !== desiredPort) {
  console.log(
    `[port-policy] Port ${desiredPort} is busy; leaving existing process untouched and using ${selectedPort}.`
  );
}

const child = spawn(
  process.platform === "win32" ? "npx.cmd" : "npx",
  ["vite", "--host", host, "--port", String(selectedPort), "--strictPort"],
  {
    cwd: frontendDir,
    stdio: "inherit",
    env: process.env,
  }
);

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
