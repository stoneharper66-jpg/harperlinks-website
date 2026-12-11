// The website's own server, for hosting on Railway next to the dashboard.
// No dependencies. Does what Netlify did for this folder:
//   - serves the files, with clean URLs (/terms -> terms.html, /bots -> /bots/)
//   - 301s /terms.html and /privacy.html to their clean URLs
//   - applies the headers in _headers (CSP, nosniff, long cache for /assets)
//   - serves 404.html for anything missing
// Run: PORT=4870 node server.js

const http = require("http");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 4870;

const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8", ".mp4": "video/mp4", ".webm": "video/webm", ".woff2": "font/woff2", ".woff": "font/woff",
};
const COMPRESS = new Set([".html", ".css", ".js", ".json", ".svg", ".txt", ".xml"]);
const REDIRECTS = { "/terms.html": "/terms", "/privacy.html": "/privacy" };
// Never served, even though they sit in the folder.
const PRIVATE = /^\/(\.|node_modules\/|server\.js$|coming-soon\.html$|package(-lock)?\.json$|netlify\.toml$|_headers$|wrangler\.jsonc$|deploy\.sh$)/;

// _headers: "path pattern" lines followed by indented "Name: value" lines.
function loadHeaders() {
  const rules = [];
  let cur = null;
  let text = "";
  try { text = fs.readFileSync(path.join(ROOT, "_headers"), "utf8"); } catch { return rules; }
  for (const line of text.split("\n")) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    if (!/^\s/.test(line)) { cur = { pattern: line.trim(), headers: {} }; rules.push(cur); continue; }
    const i = line.indexOf(":");
    if (cur && i > 0) cur.headers[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return rules.map((r) => ({
    re: new RegExp("^" + r.pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$"),
    headers: r.headers,
  }));
}
const HEADER_RULES = loadHeaders();

function headersFor(urlPath) {
  const out = {};
  for (const r of HEADER_RULES) if (r.re.test(urlPath)) Object.assign(out, r.headers);
  return out;
}

// Resolve a URL path to a file, Netlify-style. Returns { file } or { redirect }.
function resolve(urlPath) {
  const safe = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, "");
  const abs = path.join(ROOT, safe);
  if (!abs.startsWith(ROOT)) return null;
  let st = null;
  try { st = fs.statSync(abs); } catch { st = null; }
  if (st && st.isFile()) return { file: abs };
  if (st && st.isDirectory()) {
    if (!urlPath.endsWith("/")) return { redirect: urlPath + "/" };
    const idx = path.join(abs, "index.html");
    if (fs.existsSync(idx)) return { file: idx };
    return null;
  }
  if (!path.extname(abs) && fs.existsSync(abs + ".html")) return { file: abs + ".html" };
  return null;
}

function send(req, res, file, status, extra) {
  const ext = path.extname(file).toLowerCase();
  const headers = Object.assign({ "Content-Type": TYPES[ext] || "application/octet-stream" }, extra);
  if (!headers["Cache-Control"]) headers["Cache-Control"] = ext === ".html" ? "no-cache" : "public, max-age=3600";
  const gzip = COMPRESS.has(ext) && /\bgzip\b/.test(req.headers["accept-encoding"] || "");
  if (gzip) { headers["Content-Encoding"] = "gzip"; headers["Vary"] = "Accept-Encoding"; }
  res.writeHead(status, headers);
  if (req.method === "HEAD") return res.end();
  const stream = fs.createReadStream(file);
  stream.on("error", () => res.destroy());
  (gzip ? stream.pipe(zlib.createGzip()) : stream).pipe(res);
}

const server = http.createServer((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405, { Allow: "GET, HEAD" }); return res.end(); }
  let urlPath;
  try { urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch { res.writeHead(400); return res.end(); }
  const query = req.url.includes("?") ? req.url.slice(req.url.indexOf("?")) : "";

  if (urlPath === "/healthz") { res.writeHead(200, { "Content-Type": "text/plain" }); return res.end("ok"); }
  if (REDIRECTS[urlPath]) { res.writeHead(301, { Location: REDIRECTS[urlPath] + query }); return res.end(); }

  const extra = headersFor(urlPath);
  // Testing on this computer: the page talks to the local dashboard
  // (localhost:4799), which the live policy rightly doesn't allow.
  if (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || "") && extra["Content-Security-Policy"]) {
    extra["Content-Security-Policy"] = extra["Content-Security-Policy"]
      .replace("connect-src 'self'", "connect-src 'self' http://localhost:4799")
      .replace(/;\s*upgrade-insecure-requests/, "");
  }
  // Coming soon: the only page anyone sees is coming-soon.html (plus the
  // privacy and terms pages it links to, and the files it needs). The real
  // site stays in the folder, untouched, for when we open. COMING_SOON=off
  // shows the full site (for building it locally).
  if (process.env.COMING_SOON !== "off") {
    const isFile = /\.(css|js|png|jpe?g|webp|svg|gif|ico|woff2?|mp4|webm|txt|xml)$/i.test(urlPath);
    const open = urlPath === "/privacy" || urlPath === "/terms" || urlPath === "/robots.txt" || urlPath.startsWith("/assets/") || urlPath === "/favicon.ico";
    if (urlPath === "/" || urlPath === "/index.html") {
      return send(req, res, path.join(ROOT, "coming-soon.html"), 200, extra);
    }
    if (!open && !isFile) { res.writeHead(302, { Location: "/", "Cache-Control": "no-store" }); return res.end(); }
    if (!open && isFile && !/\.(png|jpe?g|webp|svg|ico)$/i.test(urlPath)) { res.writeHead(302, { Location: "/" }); return res.end(); }
  }

  const hit = PRIVATE.test(urlPath) ? null : resolve(urlPath);
  if (hit && hit.redirect) { res.writeHead(301, { Location: hit.redirect + query }); return res.end(); }
  if (hit) return send(req, res, hit.file, 200, extra);
  send(req, res, path.join(ROOT, "404.html"), 404, headersFor("/404.html"));
});

server.listen(PORT, () => console.log(`HarperLinks website on http://localhost:${PORT}`));
