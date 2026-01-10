const express = require("express");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 5000;

const ROOT = __dirname;
const UPLOADS_DIR = path.join(ROOT, "uploads");
const PAGES_DIR = path.join(ROOT, "data", "pages");
const SITE_DIR = path.join(ROOT, "public", "site");

// Ensure folders exist
[UPLOADS_DIR, PAGES_DIR, SITE_DIR].forEach((d) => fs.mkdirSync(d, { recursive: true }));

app.use(cors());
app.use(express.json({ limit: "50mb" }));

// Serve uploaded assets + exported site
app.use("/uploads", express.static(UPLOADS_DIR));
app.use("/site", express.static(SITE_DIR));

// --- Upload handling (GrapesJS Asset Manager) ---
const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOADS_DIR),
  filename: (_, file, cb) => {
    const safe = path
      .basename(file.originalname)
      .replace(/[^\w.-]/g, "_");
    cb(null, `${Date.now()}-${safe}`);
  },
});
const upload = multer({ storage });

// GrapesJS expects { data: [{src: "..."}] }
app.post(
  "/api/assets",
  upload.fields([
    { name: "files", maxCount: 50 },
    { name: "files[]", maxCount: 50 },
  ]),
  (req, res) => {
    const f1 = (req.files && req.files["files"]) || [];
    const f2 = (req.files && req.files["files[]"]) || [];
    const files = [...f1, ...f2];

    const data = files.map((f) => ({
      src: `/uploads/${f.filename}`,
      name: f.originalname,
    }));

    res.json({ data });
  }
);

// --- Page save/load (GrapesJS project data) ---
app.get("/api/pages", (req, res) => {
  const files = fs.readdirSync(PAGES_DIR).filter((f) => f.endsWith(".json"));
  const slugs = files.map((f) => f.replace(/\.json$/, ""));
  res.json({ slugs });
});

app.get("/api/pages/:slug", (req, res) => {
  const { slug } = req.params;
  const filePath = path.join(PAGES_DIR, `${slug}.json`);
  if (!fs.existsSync(filePath)) {
    return res.json({ projectData: null });
  }
  const json = JSON.parse(fs.readFileSync(filePath, "utf8"));
  res.json(json);
});

app.post("/api/pages/:slug", (req, res) => {
  const { slug } = req.params;
  const filePath = path.join(PAGES_DIR, `${slug}.json`);
  fs.writeFileSync(filePath, JSON.stringify(req.body || {}, null, 2), "utf8");
  res.json({ ok: true });
});

// --- Export to static HTML ---
app.post("/api/export/:slug", (req, res) => {
  const { slug } = req.params;
  const { html, css, title } = req.body || {};

  if (!html) return res.status(400).json({ ok: false, error: "Missing html" });

  const outDir = path.join(SITE_DIR, slug);
  fs.mkdirSync(outDir, { recursive: true });

  const doc = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${(title || slug).replace(/</g, "&lt;")}</title>
  <style>${css || ""}</style>
</head>
<body>
${html}
</body>
</html>`;

  fs.writeFileSync(path.join(outDir, "index.html"), doc, "utf8");
  res.json({ ok: true, url: `/site/${slug}/` });
});

app.listen(PORT, () => {
  console.log(`Backend running: http://localhost:${PORT}`);
  console.log(`Uploads served at:  http://localhost:${PORT}/uploads/...`);
  console.log(`Site served at:     http://localhost:${PORT}/site/<slug>/`);
});
