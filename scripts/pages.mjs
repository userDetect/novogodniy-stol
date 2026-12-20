import {build} from "esbuild";
import {mkdir,readFile,writeFile,copyFile} from "node:fs/promises";
await mkdir("docs",{recursive:true});
await build({
 stdin:{contents:`import {createRoot} from "react-dom/client";
 import Menu from "./app/menu";
 createRoot(document.getElementById("root")).render(<Menu server="https://novogodniy-stol-2027.drytuna64.chatgpt.site"/>);`,loader:"tsx",resolveDir:process.cwd()},
 bundle:true,minify:true,jsx:"automatic",outfile:"docs/app.js",define:{"process.env.NODE_ENV":'"production"'}
});
await writeFile("docs/index.html",`<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer">
<title>Новогодний стол · 2027</title><link rel="icon" href="./favicon.svg">
<link rel="stylesheet" href="./style.css?v=2"></head><body>
<div id="root"></div><script src="./app.js?v=2"></script></body></html>`);
await writeFile("docs/style.css",(await readFile("app/globals.css","utf8")).replaceAll("url(/","url(./"));
for(const name of ["favicon.svg","food.webp","winter.webp","serving.svg"])await copyFile("public/"+name,"docs/"+name);
await writeFile("docs/.nojekyll","");
