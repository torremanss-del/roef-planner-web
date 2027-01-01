// Copies the shared parts of the Next.js app into ./html: the stylesheet,
// pictures, fonts and the logic in ./lib with its types removed.
// Run `npm run sync-html` after changing any of those.
// It never touches html/index.html or html/js/app.js, which are written by hand.
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import ts from "typescript";

// Load order matters: plain scripts share one scope.
const FILES = ["data", "engine", "dates", "store", "calendar", "audio", "player", "drag", "body"];

for (const name of FILES) {
  const source = readFileSync(`lib/${name}.ts`, "utf8")
    .replace(/^import [\s\S]*?;\n/gm, "")
    .replace(/^$/gm, "//:blank") // the compiler drops empty lines; keep them readable
    .replace('PHOTO_BASE = "/poses/"', 'PHOTO_BASE = "images/poses/"');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, verbatimModuleSyntax: true },
  });
  const plain = outputText.replace(/^export \{\};?\n/gm, "").replace(/^export /gm, "")
    .replace(/^ +/gm, (s) => " ".repeat(Math.ceil(s.length / 2)))
    .replace(/^ *\/\/:blank$/gm, "")
    .replace(/\n{3,}/g, "\n\n");
  // Comments above an import or a type are dropped too; put the file's heading back.
  const heading = readFileSync(`lib/${name}.ts`, "utf8").match(/^(\/\/.*\n)+/)?.[0] ?? "";
  writeFileSync(`html/js/${name}.js`, plain.startsWith(heading) ? plain : heading + "\n" + plain.trimStart());
}

const css = readFileSync("app/globals.css", "utf8").replaceAll('url("/fonts/', 'url("../fonts/');
writeFileSync("html/css/style.css", css);
cpSync("public/poses", "html/images/poses", { recursive: true });
cpSync("public/fonts", "html/fonts", { recursive: true });
console.log("html/ is up to date");
