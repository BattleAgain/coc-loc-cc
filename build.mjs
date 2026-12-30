import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
  copyFileSync as cp,
} from "node:fs";
import { build, transform } from "esbuild";
import { ALL, ENGINES } from "./src/data.js";
for (const n of ["jsqr", "lucide-static"])
  cp(
    `node_modules/${n}/LICENSE`,
    `./${n === "jsqr" ? "jsQR" : "Lucide"}-LICENSE.txt`,
  );
const raw = (p) => read(p, "utf8"),
  esc = (s) =>
    s
      .replaceAll("&", "&amp;")
      .replaceAll('"', "&quot;")
      .replaceAll("<", "&lt;");
const names =
  "cloud chart-no-axes-combined folder-open image mailbox key-round scroll-text sparkles mail messages-square flame car-front soup tv swords smartphone".split(
    " ",
  );
const colors =
  "fff0de:b8540b e2edff:2b59ac e0f1f0:08796f eee8ff:7351b0 fce7e8:a33751 dcf4ea:126455 e4ebef:344f62 f0e7ff:7742b1 e1edff:315da4 def2f6:006979 ffe6db:c54516 e1f2ea:13674f fcf0d4:885613".split(
    " ",
  );
function icon(n) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    raw(`node_modules/lucide-static/icons/${n}.svg`)
      .split("<svg")[1]
      .split(">")
      .slice(1)
      .join(">")
      .replace(/\s+/g, " ")
      .trim()
  );
}
for (const { url } of [...ALL, ...ENGINES])
  if (new URL(url).protocol !== "https:") throw Error("Expected HTTPS");
if (new Set(ALL.map((a) => a.url)).size !== ALL.length)
  throw Error("Duplicate URL");
const links = ALL.map(({ name, url, desc }, i) => {
  const [t, c] = colors[i % colors.length].split(":");
  return `<a draggable="false" href="${esc(url)}" title="${esc(desc)}" target="_blank" rel="noopener noreferrer" style="--t:#${t};--i:#${c}">${icon(names[i] || "globe")}${esc(name)}</a>`;
}).join("");
const opt = { minify: true, charset: "utf8", target: "es2020" };
const js = (
  await build({
    ...opt,
    entryPoints: ["src/main.js"],
    bundle: true,
    external: ["./scanner.js"],
    write: false,
  })
).outputFiles[0].text;
const css = (await transform(raw("src/style.css"), { ...opt, loader: "css" }))
  .code;
write(
  "./index.html",
  raw("src/page.html")
    .replace(/@([a-z-]+)@/g, (_, n) => icon(n))
    .replace("LINKS_HERE", () => links)
    .replace("CSS_HERE", () => css)
    .replace("JS_HERE", () => js),
);
await build({
  ...opt,
  entryPoints: ["src/scanner.js"],
  format: "esm",
  outfile: "./scanner.js",
});
await build({
  ...opt,
  stdin: {
    contents: `import decode from 'jsqr';self.onmessage=({data:{data,w,h}})=>{postMessage(decode(data,w,h)?.data||'')}`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  outfile: "./decode.js",
});

// Home-screen icon (src/icon.svg design: light background, teal mountain)
// and web app manifest, so adding to the home screen opens standalone.
cp("src/icon.svg", "./icon.svg");
write(
  "./manifest.webmanifest",
  JSON.stringify(
    {
      name: "MeNav · TMLGBD",
      short_name: "MeNav",
      description: "MeNav 个人导航，搜索、常用网站和本地扫码。",
      lang: "zh-CN",
      start_url: ".",
      scope: ".",
      display: "standalone",
      background_color: "#f5f8f7",
      theme_color: "#f5f8f7",
      icons: [
        { src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      ],
    },
    null,
    2,
  ) + "\n",
);
