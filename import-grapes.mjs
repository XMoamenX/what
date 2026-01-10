import fs from "fs";
import path from "path";

const inputFile = process.argv[2];        // e.g. ./gjs-project.grapesjs
const slug = process.argv[3] || "home";   // e.g. home or spark

if (!inputFile) {
  console.error("Usage: node import-grapes.mjs <path-to-gjs-project.grapesjs> [slug]");
  process.exit(1);
}

const projectData = JSON.parse(fs.readFileSync(inputFile, "utf8"));
const outPath = path.join("backend", "data", "pages", `${slug}.json`);

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify({ projectData }, null, 2), "utf8");

console.log(`Imported to: ${outPath}`);
