import fs from "fs";
import path from "path";

const inputFile = process.argv[2] || "./gjs-project.grapesjs";
const slug = process.argv[3] || "home";

const project = JSON.parse(fs.readFileSync(inputFile, "utf8"));

let removedScripts = 0;
let removedModulePreload = 0;

// Remove scripts + modulepreload from <head> inside every page/frame
const pages = project.pages || [];
for (const page of pages) {
  const frames = page.frames || [];
  for (const frame of frames) {
    const comp = frame.component;
    if (!comp || !comp.head || !Array.isArray(comp.head.components)) continue;

    comp.head.components = comp.head.components.filter((node) => {
      const tag = node.tagName || node.type; // grapesjs sometimes uses type:"script"
      const attrs = node.attributes || {};
      const rel = attrs.rel;

      // Remove any script tags (module, cookies, intercom, etc.)
      if (tag === "script" || node.type === "script") {
        // Optional: keep JSON-LD if you want (harmless)
        if (attrs.type === "application/ld+json") return true;

        removedScripts += 1;
        return false;
      }

      // Remove modulepreload links (Nuxt/Vite bundles)
      if (tag === "link" && rel === "modulepreload") {
        removedModulePreload += 1;
        return false;
      }

      return true;
    });
  }
}

// Wrap into the backend format your repo expects
const outPath = path.join("backend", "data", "pages", `${slug}.json`);
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify({ projectData: project }, null, 2), "utf8");

console.log(`Wrote: ${outPath}`);
console.log(`Removed scripts: ${removedScripts}`);
console.log(`Removed modulepreload links: ${removedModulePreload}`);
