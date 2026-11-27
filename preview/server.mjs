import {createServer} from "node:http";
import {renderPreview} from "./build.mjs";

const port = 4173;
createServer((req, res) => {
  if (req.method !== "GET" || new URL(req.url, "http://localhost").pathname !== "/") {
    res.writeHead(404).end();
    return;
  }
  try {
    const html = renderPreview();
    res.writeHead(200, {"Content-Type":"text/html; charset=utf-8", "Cache-Control":"no-store"}).end(html);
  } catch (error) {
    console.error(error);
    res.writeHead(500, {"Content-Type":"text/plain; charset=utf-8"}).end("Preview build failed. Check the terminal.");
  }
}).listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
