import {readFileSync, writeFileSync, mkdirSync, rmSync} from "node:fs";
import {extname, resolve, dirname, sep} from "node:path";
import {fileURLToPath} from "node:url";
import {renderBreadcrumbs, renderHero, renderCatalogHead, renderHomeSections, renderGuidePage} from "./content-blocks.mjs";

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
const cardPage = "cards-04.html";
const storefrontPages = new Set([cardPage]);
export const pages = new Map([
  [cardPage, base],
  ["terms.html", "/rent-pilot/terms.html"],
  ["rides.html", "/rent-pilot/rides.html"],
  ["guide.html", "/rent-pilot/terms.html"]
]);

function previewScript(src, page) {
  const source = readFileSync(assetPath(src, base), "utf8");
  const target = storefrontPages.has(page) ? page : cardPage;
  // Keep catalogue navigation on the single approved design.
  return source.replace("new URL('/rent/', location.origin)", `new URL('${target}', location.href)`)
    .replace("location.assign('/rent/?lang='", `location.assign('${target}?lang='`)
    .replace("link.href = url.pathname + url.search + url.hash", "link.href = url.href")
    .replace("image.src='/rent-pilot/assets/rent-avatar-original.png'", "image.src=document.querySelector('link[rel=icon]').href");
}

function previewNotice() {
  const message = '<p data-en="Design preview · sample bikes and bookings">Предпросмотр · тестовые байки и заявки</p>';
  return '<aside class="preview-notice">' + message + '</aside>';
}

export function renderPreview(page = cardPage) {
  if (!pages.has(page)) throw new Error("Unknown preview page: " + page);
  let html = readFileSync(assetPath(pages.get(page), base), "utf8");
  const scripts = storefrontPages.has(page)
    ? [readFileSync(resolve(directory, "fixtures.js"), "utf8"), readFileSync(resolve(site, "contract-pdf-lib.js"), "utf8")]
    : [];
  html = html.replace(/<script\b([^>]*?)\bsrc=["']([^"']+)["']([^>]*)>\s*<\/script>/gi,
    (_, before, src) => { scripts.push(previewScript(src, page)); return ""; });
  if (storefrontPages.has(page)) {
    const gallery = ["adv-front.jpg", "adv-rear.jpg"].map(name =>
      "data:image/jpeg;base64," + readFileSync(resolve(directory, "assets", name)).toString("base64"));
    scripts.push("window.ananasListingGalleries=" + JSON.stringify({"demo-adv":gallery}) + ";");
  }
  scripts.push(readFileSync(resolve(directory, "listing-ui.js"), "utf8"));
  const cataloguePage = storefrontPages.has(page) ? page : cardPage;
  html = html.replace(/href="\/rent\/\?page=(terms|rides)/g, 'href="$1.html')
    .replaceAll('href="/rent/', `href="${cataloguePage}`);
  html = html.replace(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/gi, (_, href) => {
    const css = readFileSync(assetPath(href, base), "utf8");
    return "<style>" + css.replace(/url\(\s*["']?([^)'"]+?)["']?\s*\)/gi,
      (_, src) => "url(" + dataUri(src, new URL(href, "https://preview.invalid" + base).pathname) + ")") + "</style>";
  });
  const requestLink = `<a class="request-nav-link" href="${cataloguePage}?view=request" data-edition-link data-en="Contact about a request">Связаться по заявке</a>`;
  html = html.replace(/<nav class="rental-nav"[\s\S]*?<\/nav>/, nav => nav.replace("</nav>", requestLink + "</nav>"));
  if (page === "guide.html") {
    html = html.replace(/<main\b[^>]*>[\s\S]*?<\/main>/i,
      `<main class="wrap rental-info-page rental-guide-page">${renderGuidePage()}</main>`);
    html = html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i,
      '<title data-en="Rider’s guide · Ananas Rent Co.">Памятка райдера · Ananas Rent Co.</title>');
    html = html.replace(/<meta name="description" content="[^"]*">/i,
      '<meta name="description" content="Короткая памятка Ananas Rent Co.: права, шлем, топливо, торможение и помощь в дороге в Паттайе.">');
    html = html.replace(/<link rel="canonical" href="[^"]*">/i,
      '<link rel="canonical" href="https://ananas.arok.pro/guide.html">');
    html = html.replace('<a href="terms.html" aria-current="page"', '<a href="terms.html"');
  }
  html = html.replace(/(<main\b[^>]*>)/i, "$1" + renderBreadcrumbs(cataloguePage, page));
  if (storefrontPages.has(page)) {
    html = html.replace(/<header class="page-title site-hero">[\s\S]*?<\/header>/, renderHero());
    html = html.replace(/<div class="catalog-head">[\s\S]*?<\/div>\s*<p id="demo-label"/,
      () => renderCatalogHead() + '\n          <p id="demo-label"');
  }
  const previewCss = readFileSync(resolve(directory, "card-variants.css"), "utf8") +
    "\n" + readFileSync(resolve(directory, "site-enhancements.css"), "utf8") +
    "\n" + readFileSync(resolve(directory, "listing-enhancements.css"), "utf8");
  html = html.replace(/<\/head>/i, "<style>" + previewCss + "</style>\n</head>");
  html = html.replace(/(<img\b[^>]*?\bsrc=|<link rel="icon" href=)"([^"]+)"/gi,
    (_, prefix, src) => prefix + '"' + dataUri(src, base) + '"');
  const policy = "default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'; form-action 'none'; base-uri 'none'";
  html = html.replace(/<head>/i, '<head><meta http-equiv="Content-Security-Policy" content="' + policy + '"><meta name="robots" content="noindex,nofollow">');
  const footer = `<footer class="site-footer"><div class="site-footer-grid"><section><h2>Ananas Rent Co.</h2><p data-en="Motorbike rental in Pattaya. Clear rates, real availability and help on the road.">Аренда байков в Паттайе. Понятные цены, актуальное наличие и помощь в дороге.</p></section><nav aria-label="Ссылки в подвале" data-en-label="Footer links"><h2 data-en="Explore">Разделы</h2><a href="terms.html" data-edition-link data-en="Rental terms">Условия проката</a><a href="rides.html" data-edition-link data-en="Where to ride">Куда съездить</a><a href="guide.html" data-edition-link data-en="Rider’s guide">Памятка райдера</a><a href="${cataloguePage}?view=request" data-edition-link data-en="Contact about a request">Связаться по заявке</a></nav><nav aria-label="Способы связи" data-en-label="Contact methods"><h2 data-en="Contact us">Связаться</h2><a href="https://t.me/Ananas_Rent_Co" target="_blank" rel="noopener noreferrer">Telegram · @Ananas_Rent_Co</a><a href="https://wa.me/66813263930" target="_blank" rel="noopener noreferrer">WhatsApp · +66 81 326 3930</a><a href="tel:+66813263930" data-en="Call · +66 81 326 3930">Позвонить · +66 81 326 3930</a></nav></div><p class="site-footer-note">Ananas Rent Co. · Pattaya, Thailand</p></footer>`;
  const homeSections = storefrontPages.has(page) ? renderHomeSections() : "";
  html = html.replace(/<\/main>/i, homeSections + footer + "</main>");
  html = html.replace(/<body\b[^>]*>/i, match => {
    const body = storefrontPages.has(page) ? match.replace(/>$/, ' data-card-variant="minimal">') : match;
    return body + previewNotice();
  });
  const contact = `<div class="quick-contact" data-quick-contact><section id="quick-contact-panel" class="quick-contact-panel" role="dialog" aria-modal="false" aria-labelledby="quick-contact-title" hidden><div class="quick-contact-head"><div><h2 id="quick-contact-title" data-en="Contact Ananas Rent">Связаться с нами</h2><p data-en="Choose a convenient way to ask about a bike or booking.">Выберите удобный способ задать вопрос о байке или брони.</p></div><button class="quick-contact-close" type="button" data-contact-close aria-label="Закрыть способы связи" data-en-label="Close contact options"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div><nav class="quick-contact-links" aria-label="Способы связи" data-en-label="Contact methods"><a class="quick-contact-link" href="https://t.me/MaksimMilko" target="_blank" rel="noopener noreferrer"><span class="quick-contact-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m21 3-7.5 18-4.2-7.2L3 10.5 21 3Z"/><path d="m9.3 13.8 4.2-4.2"/></svg></span><span class="quick-contact-copy"><strong>Telegram</strong><small>@MaksimMilko</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></a><a class="quick-contact-link" href="https://wa.me/66813263930" target="_blank" rel="noopener noreferrer"><span class="quick-contact-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4A8 8 0 1 1 20 11.5Z"/><path d="M8.5 8.5c.5 3 2 4.5 5 5l1.5-1 2 1c-.5 2-1.5 2.5-3 2-4-1-6.5-3.5-7.5-7.5 0-1.5.5-2.5 2-3l1 2-1 1.5Z"/></svg></span><span class="quick-contact-copy"><strong>WhatsApp</strong><small>+66 81 326 3930</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></a><a class="quick-contact-link" href="tel:+66813263930"><span class="quick-contact-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3H4.5C3.7 3 3 3.7 3 4.5 3 13.6 10.4 21 19.5 21c.8 0 1.5-.7 1.5-1.5V17l-4-1-1.5 2c-4.5-1.5-8-5-9.5-9.5L8 7 7 3Z"/></svg></span><span class="quick-contact-copy"><strong data-en="Phone call">Позвонить</strong><small>+66 81 326 3930</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></a></nav></section><button class="quick-contact-toggle" type="button" data-contact-toggle aria-expanded="false" aria-controls="quick-contact-panel" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4A8 8 0 1 1 20 11.5Z"/><path d="M8 11.5h.01M12 11.5h.01M16 11.5h.01"/></svg><span data-en="Ask a question">Задать вопрос</span></button></div>`;
  html = html.replace(/<\/body>/i, contact + "\n</body>");
  return html.replace(/<\/body>/i, () => scripts.map(scriptTag).join("\n") + "\n</body>");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const output = resolve(directory, "../dist");
  rmSync(output, {recursive:true, force:true});
  mkdirSync(output, {recursive:true});
  for (const name of pages.keys()) writeFileSync(resolve(output, name), renderPreview(name));
  writeFileSync(resolve(output, "index.html"), renderPreview(cardPage));
  console.log(["index.html", ...pages.keys()].map(name => "dist/" + name).join(", "));
}
