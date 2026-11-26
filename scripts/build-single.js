// Bundles the CPU practice mode into one HTML file that needs no server.
const fs = require("fs");
const path = require("path");
const pub = path.join(__dirname, "..", "public");
const read = (f) => fs.readFileSync(path.join(pub, f), "utf8");
let html = read("index.html")
  .replace('<link rel="stylesheet" href="style.css" />', () => `<style>\n${read("style.css")}</style>`)
  .replace('<script src="/socket.io/socket.io.js"></script>\n', "");
for (const f of ["core.js", "ai.js", "app.js"]) {
  html = html.replace(`<script src="${f}"></script>`, () => `<script>\n${read(f)}</script>`);
}
fs.mkdirSync(path.join(__dirname, "..", "dist"), { recursive: true });
fs.writeFileSync(path.join(__dirname, "..", "dist", "index.html"), html);
console.log("dist/index.html", html.length, "bytes");
