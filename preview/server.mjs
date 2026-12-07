import {createServer} from "node:http";
import {pages, renderPreview} from "./build.mjs";

const args = process.argv.slice(2);
function option(name, fallback) {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
}
const host = option("--host", "127.0.0.1");
const port = Number(option("--port", "4173"));
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid --port value");
createServer((req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  const page = path === "/" ? "cards-04.html" : path.slice(1);
  if (req.method !== "GET" || !pages.has(page)) {
    res.writeHead(404).end();
    return;
  }
  try {
    const html = renderPreview(page);
    res.writeHead(200, {"Content-Type":"text/html; charset=utf-8", "Cache-Control":"no-store"}).end(html);
  } catch (error) {
    console.error(error);
    res.writeHead(500, {"Content-Type":"text/plain; charset=utf-8"}).end("Preview build failed. Check the terminal.");
  }
}).listen(port, host, () => console.log(`http://${host}:${port}`));
