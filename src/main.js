import grapesjs from "grapesjs";
import "grapesjs/dist/css/grapes.min.css";
import "./style.css";
import presetWebpage from "grapesjs-preset-webpage";
import exportPlugin from "grapesjs-plugin-export";

// In dev, Vite will proxy /api, /uploads, /site to backend
const API = "";

const slugInput = document.getElementById("slug");
const btnLoad = document.getElementById("btnLoad");
const btnSave = document.getElementById("btnSave");
const btnExport = document.getElementById("btnExport");
const previewLink = document.getElementById("preview");

const editor = grapesjs.init({
  container: "#gjs",
  height: "100%",
  fromElement: false,
  // Added grapesjs-plugin-export (Export to ZIP)
  plugins: [presetWebpage, exportPlugin],
  pluginsOpts: {
    "grapesjs-plugin-export": {
      btnLabel: "EXPORT TO ZIP",
      // You can customize more options here
      // https://www.npmjs.com/package/grapesjs-plugin-export
    },
  },

  assetManager: {
    upload: `${API}/api/assets`,
    uploadName: "files",
    // optional: show already uploaded files if you add an endpoint later
  },

  storageManager: {
    type: "remote",
    autosave: false,
    autoload: false,
    options: {
      remote: {
        // will be set dynamically below
        urlStore: "",
        urlLoad: "",
        onStore: (data) => ({ projectData: data }),
        onLoad: (result) => (result && result.projectData ? result.projectData : result),
      },
    },
  },
});

function setStorageUrls(slug) {
  const url = `/api/pages/${slug}`;

  // Update remote storage configuration in a version-safe way
  const sm = editor.StorageManager;
  const cfg = sm.getConfig();

  cfg.options = cfg.options || {};
  cfg.options.remote = cfg.options.remote || {};

  cfg.options.remote.urlStore = url;
  cfg.options.remote.urlLoad = url;
}


async function savePage() {
  const slug = slugInput.value.trim() || "home";

  try {
    const projectData = editor.getProjectData(); // GrapesJS-native project dump

    const res = await fetch(`/api/pages/${encodeURIComponent(slug)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectData }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Save failed (${res.status}): ${text}`);
    }

    alert(`Saved: ${slug}`);
  } catch (e) {
    console.error(e);
    alert(e?.message || String(e));
  }
}

async function loadPage() {
  const slug = slugInput.value.trim() || "home";

  try {
    const res = await fetch(`/api/pages/${encodeURIComponent(slug)}`);
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Load failed (${res.status}): ${text}`);
    }

    const json = await res.json();

    if (!json?.projectData) {
      alert(`No saved data for slug: ${slug}`);
      return;
    }

    // Load into editor
    editor.loadProjectData(json.projectData);

    alert(`Loaded: ${slug}`);
  } catch (e) {
    console.error(e);
    alert(e?.message || String(e));
  }
}

async function exportPage() {
  const slug = slugInput.value.trim() || "home";
  setStorageUrls(slug);

  const html = editor.getHtml();
  const css = editor.getCss();

  const res = await fetch(`/api/export/${slug}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ html, css, title: slug }),
  });

  const json = await res.json();
  if (!json.ok) {
    alert(json.error || "Export failed");
    return;
  }
  window.open(json.url, "_blank", "noreferrer");
}

// Export the current project as a ZIP file via grapesjs-plugin-export
function exportZip() {
  try {
    editor.runCommand("gjs-export-zip");
  } catch (e) {
    console.error(e);
    alert(e?.message || String(e));
  }
}

btnLoad.addEventListener("click", loadPage);
btnSave.addEventListener("click", savePage);
// Default behavior: ZIP export.
// Hold SHIFT while clicking to use the backend export endpoint (/api/export/:slug)
btnExport.addEventListener("click", (ev) => {
  if (ev?.shiftKey) return exportPage();
  return exportZip();
});

// default
setStorageUrls("home");
