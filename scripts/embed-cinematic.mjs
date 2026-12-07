// Optional maintainer command. The deployed index.html needs no build or npm.
import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";
const { outputFiles, metafile } = await build({
  entryPoints: ["scripts/cinematic.js"],
  bundle: true,
  minify: true,
  format: "iife",
  target: ["es2020"],
  legalComments: "eof",
  write: false,
  metafile: true,
  nodePaths: process.env.CINEMA_NODE_PATH ? [process.env.CINEMA_NODE_PATH] : [],
});
let html = await readFile("index.html", "utf8");
const photograph = await readFile("assets/midnight-car.jpg");
const robot = await readFile("assets/robot-lab.jpg");
const profile = await readFile("assets/profile.jpg");
const avatar = await readFile("assets/profile-avatar.jpg");
const brandLogo =
  "data:image/png;base64," +
  (await readFile("assets/thryvonix-emblem.png")).toString("base64");
const brandIcon =
  "data:image/png;base64," +
  (await readFile("assets/thryvonix-favicon.png")).toString("base64");
html = html.replace(
  /(<img\b[^>]*\bdata-brand-logo[^>]*\bsrc=")[^"]*(")/g,
  (_, a, b) => a + brandLogo + b,
);
html = html.replace(
  /(<link\s+rel="icon"\s+href=")[^"]*("\s*\/>)/,
  (_, a, b) => a + brandIcon + b,
);

const uri = (data) => "data:image/jpeg;base64," + data.toString("base64");
html = html.replace(
  /(<img\b[^>]*\bid="portrait"[^>]*\bsrc=")[^"]*(")/,
  (_, a, b) => a + uri(avatar) + b,
);
html = html.replace(
  /\/\* PROFILE MEDIA START \*\/[\s\S]*?\/\* PROFILE MEDIA END \*\//,
  () =>
    "/* PROFILE MEDIA START */\nconst profilePhoto = " +
    JSON.stringify(uri(profile)) +
    ";\n/* PROFILE MEDIA END */",
);

const css = (await readFile("scripts/cinematic.css", "utf8"))
  .replace(
    "__CINEMA_IMAGE__",
    "data:image/jpeg;base64," + photograph.toString("base64"),
  )
  .replace(
    "__ROBOT_IMAGE__",
    "data:image/jpeg;base64," + robot.toString("base64"),
  );
const theme = `<!-- ORIGIN THEME START -->\n<style id="origin-theme">\n${css}\n</style>\n<!-- ORIGIN THEME END -->`;
const runtime = `<!-- ORIGIN RUNTIME START -->\n<script data-origin-runtime>\n${outputFiles[0].text.replace(/[ \t]+$/gm, "").replace(/<\/script/gi, "<\\/script")}\n</script>\n<!-- ORIGIN RUNTIME END -->`;
html = html.includes("<!-- ORIGIN THEME START -->")
  ? html.replace(
      /<!-- ORIGIN THEME START -->[\s\S]*?<!-- ORIGIN THEME END -->/,
      () => theme,
    )
  : html.replace("</head>", () => theme + "\n</head>");
html = html.includes("<!-- ORIGIN RUNTIME START -->")
  ? html.replace(
      /<!-- ORIGIN RUNTIME START -->[\s\S]*?<!-- ORIGIN RUNTIME END -->/,
      () => runtime,
    )
  : html.replace("</body>", () => runtime + "\n</body>");
await writeFile("index.html", html);
console.log(
  `Embedded ${(outputFiles[0].text.length / 1024).toFixed(0)} KiB of Three.js + GSAP and cinematic code. ${Object.keys(metafile.inputs).length} source modules; no runtime CDN.`,
);
