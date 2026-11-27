import {readFileSync, writeFileSync, mkdirSync} from "node:fs";
import {extname, resolve, dirname, sep} from "node:path";
import {fileURLToPath} from "node:url";

const directory = dirname(fileURLToPath(import.meta.url));
const site = resolve(directory, "../site");
const types = {".png":"image/png", ".jpg":"image/jpeg", ".jpeg":"image/jpeg", ".webp":"image/webp", ".svg":"image/svg+xml", ".woff2":"font/woff2", ".avif":"image/avif"};
const base = "/rent-pilot/public.html";

function assetPath(value, parent) {
  const url = new URL(value, new URL(parent, "https://preview.invalid"));
  if (url.origin !== "https://preview.invalid") throw new Error("Use a local preview asset: " + value);
  const covers = {pattaya:"pattaya-cover.jpg", mt07:"pattaya-mt07.jpg"};
  const cover = covers[url.searchParams.get("cover")];
  const path = url.pathname === "/rent/api/photo" && cover
    ? "/rent-pilot/assets/" + cover : decodeURIComponent(url.pathname);
  const file = resolve(site, "." + path);
  if (!file.startsWith(site + sep)) throw new Error("Invalid site path: " + path);
  return file;
}
function dataUri(value, parent) {
  if (value.startsWith("data:") || value.startsWith("#")) return value;
  const file = assetPath(value, parent);
  const type = types[extname(file).toLowerCase()];
  if (!type) throw new Error("Unsupported inline asset: " + file);
  return "data:" + type + ";base64," + readFileSync(file).toString("base64");
}
function scriptTag(source) {
  return "<script>" + source.replace(/<\/script/gi, "<\\/script") + "</script>";
}
export const pages = new Map([["preview.html", base], ["terms.html","/rent-pilot/terms.html"], ["rides.html","/rent-pilot/rides.html"]]);

function previewScript(src) {
  const source = readFileSync(assetPath(src, base), "utf8");
  // Route public URLs to the unpacked preview both on localhost and under file://.
  return source.replace("new URL('/rent/', location.origin)", "new URL('preview.html', location.href)")
    .replace("location.assign('/rent/?lang='", "location.assign('preview.html?lang='")
    .replace("link.href = url.pathname + url.search + url.hash", "link.href = url.href")
    .replace("image.src='/rent-pilot/assets/rent-avatar-original.png'", "image.src=document.querySelector('link[rel=icon]').href");
}

export function renderPreview(page = "preview.html") {
  let html = readFileSync(assetPath(pages.get(page), base), "utf8");
  const scripts = page === "preview.html"
    ? [readFileSync(resolve(directory, "fixtures.js"), "utf8"), readFileSync(resolve(site, "contract-pdf-lib.js"), "utf8")]
    : [];
  html = html.replace(/<script\b([^>]*?)\bsrc=["']([^"']+)["']([^>]*)>\s*<\/script>/gi,
    (_, before, src) => { scripts.push(previewScript(src)); return ""; });
  html = html.replace(/href="\/rent\/\?page=(terms|rides)/g, 'href="$1.html')
    .replaceAll('href="/rent/', 'href="preview.html');
  html = html.replace(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/gi, (_, href) => {
    const css = readFileSync(assetPath(href, base), "utf8");
    return "<style>" + css.replace(/url\(\s*["']?([^)'"]+?)["']?\s*\)/gi,
      (_, src) => "url(" + dataUri(src, new URL(href, "https://preview.invalid" + base).pathname) + ")") + "</style>";
  });
  html = html.replace(/(<img\b[^>]*?\bsrc=|<link rel="icon" href=)"([^"]+)"/gi,
    (_, prefix, src) => prefix + '"' + dataUri(src, base) + '"');
  const policy = "default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'; form-action 'none'; base-uri 'none'";
  html = html.replace(/<head>/i, '<head><meta http-equiv="Content-Security-Policy" content="' + policy + '"><meta name="robots" content="noindex,nofollow">');
  html = html.replace(/<body\b[^>]*>/i, match => match + '<aside style="text-align:center;background:#fff1c2;color:#242418;padding:.4rem;font:14px system-ui" data-en="Design preview · sample bikes and bookings">Предпросмотр · тестовые байки и заявки</aside>');
  return html.replace(/<\/body>/i, () => scripts.map(scriptTag).join("\n") + "\n</body>");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const output = resolve(directory, "../dist");
  mkdirSync(output, {recursive:true});
  for (const name of pages.keys()) writeFileSync(resolve(output, name), renderPreview(name));
  console.log("dist/preview.html, dist/terms.html, dist/rides.html");
}
