import { readFileSync, writeFileSync } from "node:fs";
import { JSDOM } from "jsdom";

const read = (path) => readFileSync("dist/" + path, "utf8");
const page = read("index.html")
  .replace(
    "</head>",
    () => "<!-- " + read("DM-Sans-LICENSE.txt") + " --> </head>",
  )
  .replace(
    /<script type="module" crossorigin src="([^"]+)"><\/script>/,
    (_, file) =>
      '<script type="module">' +
      read(file).replace(/<\/script/gi, "<\\/script") +
      "</script>",
  )
  .replace(
    /<link rel="stylesheet" crossorigin href="([^"]+)">/,
    (_, file) => "<style>" + read(file) + "</style>",
  );
if (
  page.includes("./assets/index-") ||
  /GROQ_API_KEY|api\.groq\.com|gsk_[a-z0-9]{24}/i.test(page)
)
  throw Error("Vérifier les ressources et les secrets");
const { window } = new JSDOM(page, {
  runScripts: "outside-only",
  url: "http://localhost/",
});
window.eval(window.document.querySelector("script").textContent);
await new Promise((resolve) => setTimeout(resolve, 400));
if (
  !window.document
    .querySelector(".brand img")
    ?.src.startsWith("data:image/svg+xml") ||
  !page.includes("data:font/woff2")
)
  throw Error("Logo ou police manquante");
const count = window.document.querySelectorAll("tbody tr").length;
window.close();
if (count !== 40) throw Error("Nombre de lignes inattendu : " + count);
writeFileSync("HexaSelect.html", page);
console.log("Version autonome vérifiée · 40 idées");
