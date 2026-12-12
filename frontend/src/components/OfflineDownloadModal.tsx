import React, { useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileCode2,
  FolderArchive,
  HardDrive,
  Laptop,
  Upload,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { api, downloadTextFile, isStandaloneFileMode } from "../api";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface OfflineDownloadModalProps {
  open: boolean;
  onClose: () => void;
  isOnline: boolean;
  installPrompt: BeforeInstallPromptEvent | null;
  onInstallTriggered: () => void;
}

export const OfflineDownloadModal: React.FC<OfflineDownloadModalProps> = ({
  open,
  onClose,
  isOnline,
  installPrompt,
  onInstallTriggered,
}) => {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const standaloneFile = isStandaloneFileMode();

  if (!open) return null;

  const handleDownloadSelfCopy = () => {
    const html = "<!doctype html>\n" + document.documentElement.outerHTML;
    downloadTextFile("YEPP-Offline-Standalone.html", html, "text/html;charset=utf-8");
    setStatusMsg("Saved a portable offline copy of YEPP-Offline-Standalone.html.");
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const res = await installPrompt.userChoice;
    onInstallTriggered();
    setStatusMsg(
      res.outcome === "accepted"
        ? "YEPP! installed as an offline desktop/mobile app."
        : "Install prompt dismissed — you can install anytime from your browser address bar."
    );
  };

  const handleExportWorkspace = () => {
    const snapshot = api.exportWorkspace();
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(`yepp-workspace-${dateStamp}.json`, snapshot, "application/json;charset=utf-8");
    setStatusMsg("Workspace JSON backup downloaded. Import this file inside any offline copy.");
  };

  const handleImportWorkspace = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const { importedKeys } = api.importWorkspace(text);
      setStatusMsg(`Imported ${importedKeys} workspace store(s). Reloading view...`);
      setTimeout(() => window.location.reload(), 650);
    } catch {
      setStatusMsg("Invalid workspace backup JSON file.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-[#fafafa] shadow-2xl">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#0d9488] via-emerald-500 to-amber-400" />
        <div className="p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-[11px] font-bold text-teal-800 ring-1 ring-teal-200">
                  <HardDrive className="h-3.5 w-3.5 text-teal-600" />
                  100% PORTABLE &amp; OFFLINE-CAPABLE
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    isOnline
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                      : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                  }`}
                >
                  {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                  {standaloneFile
                    ? "Running from Local File (Offline)"
                    : isOnline
                      ? "Online · Cached for Offline"
                      : "Offline Mode Active"}
                </span>
              </div>
              <h2 className="mt-2.5 text-xl font-extrabold text-slate-900">
                Download &amp; Run YEPP! Offline Anywhere
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Every blueprint, 7-dimension YPP auditor score, Watch-Time packaging preview, and creator planner runs 100% locally in your browser with zero login, zero cloud lock-in, and zero internet required.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Close offline download modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {statusMsg && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{statusMsg}</span>
            </div>
          )}

          <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {/* 1. Single-file HTML */}
            <div className="rounded-2xl border border-teal-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2">
                <div className="rounded-xl bg-teal-50 p-2 text-teal-700">
                  <FileCode2 className="h-5 w-5" />
                </div>
                <div>
                  <span className="rounded bg-teal-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                    EASIEST
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900">Single-File App (.html)</h3>
                </div>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                One self-contained HTML file. Double-click it on Windows, Mac, Linux, or Chromebook — works with zero server and zero internet.
              </p>
              <div className="mt-4">
                {standaloneFile ? (
                  <button
                    type="button"
                    onClick={handleDownloadSelfCopy}
                    className="studio-btn-primary w-full justify-center text-xs"
                  >
                    <Download className="h-4 w-4" />
                    Save Copy of Offline .html
                  </button>
                ) : (
                  <a
                    href="./downloads/YEPP-Offline-Standalone.html"
                    download="YEPP-Offline-Standalone.html"
                    onClick={() =>
                      setStatusMsg("Downloading YEPP-Offline-Standalone.html — double-click to run offline.")
                    }
                    className="studio-btn-primary w-full justify-center text-xs"
                  >
                    <Download className="h-4 w-4" />
                    Download Portable .html
                  </a>
                )}
              </div>
            </div>

            {/* 2. Full Offline Studio ZIP */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2">
                <div className="rounded-xl bg-amber-50 p-2 text-amber-700">
                  <FolderArchive className="h-5 w-5" />
                </div>
                <div>
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                    USB / TEAM BUNDLE
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900">Offline Studio Bundle (.zip)</h3>
                </div>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Includes the standalone `.html`, full static PWA build, 1-click Mac/Linux/Windows local server launchers, and offline README.
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <a
                  href="./downloads/YEPP-Offline-Studio.zip"
                  download="YEPP-Offline-Studio.zip"
                  onClick={() => setStatusMsg("Downloading YEPP-Offline-Studio.zip...")}
                  className="studio-btn-secondary w-full justify-center text-xs"
                >
                  <Download className="h-4 w-4 text-amber-600" />
                  Download Offline Bundle .zip
                </a>
                <a
                  href="https://github.com/shishyan/YEPP/releases/latest"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline"
                >
                  GitHub Releases Mirror
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>

          {/* 3. Installable PWA */}
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
                  <Laptop className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">Install as Offline Desktop / Mobile App (PWA)</h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Cached automatically by the YEPP! Service Worker so <code className="rounded bg-slate-100 px-1 font-mono text-[11px]">shishyan.github.io/YEPP</code> opens even in Airplane Mode.
                  </p>
                </div>
              </div>
              {installPrompt ? (
                <button type="button" onClick={handleInstallPwa} className="studio-btn-primary text-xs">
                  <Download className="h-4 w-4" />
                  Install App Now
                </button>
              ) : (
                <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700">
                  Browser Menu &rarr; Install YEPP! Studio
                </span>
              )}
            </div>
          </div>

          {/* 4. Data Portability */}
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">Workspace Backup &amp; Restore (.json)</h3>
                <p className="mt-0.5 text-xs text-slate-600">
                  Move all your video scripts, character vault, audits, schedules, and digital products between browsers or offline copies.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={handleExportWorkspace} className="studio-btn-secondary text-xs">
                  <Download className="h-3.5 w-3.5 text-teal-600" />
                  Export .json
                </button>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="studio-btn-secondary text-xs"
                >
                  <Upload className="h-3.5 w-3.5 text-emerald-600" />
                  Import .json
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportWorkspace}
                  className="hidden"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
