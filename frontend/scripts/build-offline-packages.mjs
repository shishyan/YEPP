import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_DIR = path.resolve(__dirname, "..");
const DIST_DIR = path.join(FRONTEND_DIR, "dist");
const DOWNLOADS_DIR = path.join(DIST_DIR, "downloads");

function findAssetFiles(assetsDir) {
  if (!fs.existsSync(assetsDir)) {
    throw new Error(`Missing dist/assets directory: ${assetsDir}`);
  }
  const files = fs.readdirSync(assetsDir);
  const cssFiles = files.filter((f) => f.endsWith(".css")).sort();
  const jsFiles = files.filter((f) => f.endsWith(".js")).sort();
  if (jsFiles.length !== 1) {
    throw new Error(`Expected exactly 1 entry JS chunk for single-file offline build, found: ${jsFiles.join(", ")}`);
  }
  return { cssFiles, jsFile: jsFiles[0] };
}

function buildStandaloneHtml() {
  const indexHtmlPath = path.join(DIST_DIR, "index.html");
  const assetsDir = path.join(DIST_DIR, "assets");
  const iconSvgPath = path.join(DIST_DIR, "icons", "yepp-icon.svg");

  const indexHtml = fs.readFileSync(indexHtmlPath, "utf-8");
  const { cssFiles, jsFile } = findAssetFiles(assetsDir);

  const cssBundle = cssFiles
    .map((f) => fs.readFileSync(path.join(assetsDir, f), "utf-8"))
    .join("\n");
  const jsBundleRaw = fs.readFileSync(path.join(assetsDir, jsFile), "utf-8");
  // Prevent premature </script> termination inside inline <script type="module">
  const jsBundleSafe = jsBundleRaw.replace(/<\/script/gi, "<\\/script");

  const iconSvg = fs.existsSync(iconSvgPath)
    ? fs.readFileSync(iconSvgPath, "utf-8").trim()
    : "";
  const iconDataUri = iconSvg
    ? `data:image/svg+xml;base64,${Buffer.from(iconSvg, "utf-8").toString("base64")}`
    : "";

  let standalone = indexHtml
    .replace(/<link[^>]*rel=["']manifest["'][^>]*>\s*/gi, "")
    .replace(/<link[^>]*rel=["']stylesheet["'][^>]*>\s*/gi, "")
    .replace(/<link[^>]*rel=["']icon["'][^>]*>\s*/gi, "")
    .replace(/<script[^>]*type=["']module["'][^>]*src=["'][^"']+["'][^>]*><\/script>\s*/gi, "");

  const headInjections = [
    iconDataUri ? `    <link rel="icon" type="image/svg+xml" href="${iconDataUri}" />` : "",
    `    <style>\n${cssBundle}\n    </style>`,
    `    <script>window.__YEPP_STANDALONE_OFFLINE__ = true;</script>`,
  ]
    .filter(Boolean)
    .join("\n");

  standalone = standalone.replace("</head>", () => `${headInjections}\n  </head>`);
  standalone = standalone.replace(
    "</body>",
    () => `    <script type="module">\n${jsBundleSafe}\n    </script>\n  </body>`
  );

  fs.mkdirSync(DOWNLOADS_DIR, { recursive: true });
  const outHtmlPath = path.join(DOWNLOADS_DIR, "YEPP-Offline-Standalone.html");
  fs.writeFileSync(outHtmlPath, standalone, "utf-8");
  return outHtmlPath;
}

function buildOfflineBundleZip(standaloneHtmlPath) {
  const stageDir = path.join(DIST_DIR, "_offline_zip_stage");
  fs.rmSync(stageDir, { recursive: true, force: true });
  fs.mkdirSync(stageDir, { recursive: true });

  fs.copyFileSync(standaloneHtmlPath, path.join(stageDir, "YEPP-Offline-Standalone.html"));

  const readme = `# YEPP! Creator OS — Offline Distribution Bundle (v4.1)

Welcome! This portable archive lets anyone run **YEPP! — Universal YouTube Creator & YPP Growth Studio** 100% offline on Windows, macOS, Linux, or Chromebook.

## Option 1 — Easiest (Zero Install, Double-Click)
Open \`YEPP-Offline-Standalone.html\` in Chrome, Edge, Brave, Safari, or Firefox.
- Works completely offline via \`file://\`.
- All Blueprints, YPP 2027 Survival Audits, Watch-Time Packaging Lab, and Workspace data save locally in browser storage.
- Use **Offline App -> Export .json** anytime to back up or transfer your projects.

## Option 2 — Localhost Web Server (Enables Full PWA Install & Service Worker)
- **macOS / Linux**: run \`./start-local.sh\`
- **Windows**: double-click \`start-local.bat\` (requires Python 3 or Node/npx)

## Core YouTube Principle Built Into YEPP!
Remember Steve Jobs's reminder: *"Your time is limited, so don't waste it living someone else's life."*
Never spend your priceless creative energy copying another channel's script. YouTube exists for your authentic voice — and originality is also your strongest shield against July 2025 Inauthentic Content & 2027 YPP reviews.
`;
  fs.writeFileSync(path.join(stageDir, "README-OFFLINE.md"), readme, "utf-8");

  const startSh = `#!/usr/bin/env bash
set -euo pipefail
DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)"
echo "Starting YEPP! Offline Studio at http://127.0.0.1:8765 ..."
cd "$DIR/web"
if command -v python3 >/dev/null 2>&1; then
  (sleep 1 && (xdg-open "http://127.0.0.1:8765" >/dev/null 2>&1 || open "http://127.0.0.1:8765" >/dev/null 2>&1 || true)) &
  python3 -m http.server 8765 --bind 127.0.0.1
else
  echo "Python 3 not found — opening standalone HTML instead."
  xdg-open "$DIR/YEPP-Offline-Standalone.html" || open "$DIR/YEPP-Offline-Standalone.html"
fi
`;
  fs.writeFileSync(path.join(stageDir, "start-local.sh"), startSh, { mode: 0o755 });

  const startBat = `@echo off
set DIR=%~dp0
where python >nul 2>nul
if %ERRORLEVEL%==0 (
  start http://127.0.0.1:8765
  cd /d "%DIR%web"
  python -m http.server 8765 --bind 127.0.0.1
) else (
  start "" "%DIR%YEPP-Offline-Standalone.html"
)
`;
  fs.writeFileSync(path.join(stageDir, "start-local.bat"), startBat, "utf-8");

  const webDir = path.join(stageDir, "web");
  fs.mkdirSync(webDir, { recursive: true });
  for (const item of ["index.html", "manifest.webmanifest", "sw.js", "icons", "assets"]) {
    const src = path.join(DIST_DIR, item);
    if (fs.existsSync(src)) {
      fs.cpSync(src, path.join(webDir, item), { recursive: true });
    }
  }

  const zipPath = path.join(DOWNLOADS_DIR, "YEPP-Offline-Studio.zip");
  fs.rmSync(zipPath, { force: true });

  execFileSync(
    "python3",
    [
      "-c",
      `
import os, zipfile, sys
stage, out_zip = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(out_zip, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
    for root, _, files in os.walk(stage):
        for fn in sorted(files):
            full = os.path.join(root, fn)
            rel = os.path.relpath(full, stage)
            zf.write(full, arcname=os.path.join("YEPP-Offline-Studio", rel))
`,
      stageDir,
      zipPath,
    ],
    { stdio: "inherit" }
  );

  fs.rmSync(stageDir, { recursive: true, force: true });
  return zipPath;
}

const htmlPath = buildStandaloneHtml();
const zipPath = buildOfflineBundleZip(htmlPath);
const htmlKb = (fs.statSync(htmlPath).size / 1024).toFixed(1);
const zipKb = (fs.statSync(zipPath).size / 1024).toFixed(1);
console.log(`Built offline packages:\n  - ${htmlPath} (${htmlKb} KB)\n  - ${zipPath} (${zipKb} KB)`);
