import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Download,
  FileCode2,
  FileJson,
  FileText,
  Film,
  Music,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { downloadTextFile } from "../api";
import type { SceneDescriptor, VideoProject, VisualStyle, WordTiming } from "../types";

interface CanvasVideoPlayerProps {
  project: VideoProject;
  seekToSec?: number | null;
  onTimeUpdate?: (sec: number) => void;
}

interface StylePalette {
  bgTop: string;
  bgBottom: string;
  accent1: string;
  accent2: string;
  accent3: string;
  ink: string;
  cardBg: string;
  isLight: boolean;
}

const STYLE_PALETTES: Record<VisualStyle, StylePalette> = {
  paper_billions: {
    bgTop: "#0f766e",
    bgBottom: "#f59e0b",
    accent1: "#fb7185",
    accent2: "#10b981",
    accent3: "#fde047",
    ink: "#0f172a",
    cardBg: "rgba(15, 23, 42, 0.72)",
    isLight: false,
  },
  cinematic_noir: {
    bgTop: "#020617",
    bgBottom: "#1e1b4b",
    accent1: "#f59e0b",
    accent2: "#e2e8f0",
    accent3: "#ca8a04",
    ink: "#f8fafc",
    cardBg: "rgba(2, 6, 23, 0.84)",
    isLight: false,
  },
  watercolor_storybook: {
    bgTop: "#0ea5e9",
    bgBottom: "#fef3c7",
    accent1: "#f472b6",
    accent2: "#34d399",
    accent3: "#fb923c",
    ink: "#1e293b",
    cardBg: "rgba(15, 23, 42, 0.65)",
    isLight: false,
  },
  slate_blueprint: {
    bgTop: "#020617",
    bgBottom: "#0f172a",
    accent1: "#10b981",
    accent2: "#38bdf8",
    accent3: "#f59e0b",
    ink: "#e2e8f0",
    cardBg: "rgba(15, 23, 42, 0.85)",
    isLight: false,
  },
  anime_cel: {
    bgTop: "#1d4ed8",
    bgBottom: "#be123c",
    accent1: "#fde047",
    accent2: "#22d3ee",
    accent3: "#fb7185",
    ink: "#ffffff",
    cardBg: "rgba(15, 23, 42, 0.78)",
    isLight: false,
  },
  whiteboard_sketch: {
    bgTop: "#f8fafc",
    bgBottom: "#e2e8f0",
    accent1: "#0f172a",
    accent2: "#10b981",
    accent3: "#f59e0b",
    ink: "#0f172a",
    cardBg: "rgba(15, 23, 42, 0.90)",
    isLight: true,
  },
  "3d_diorama": {
    bgTop: "#312e81",
    bgBottom: "#0f172a",
    accent1: "#a855f7",
    accent2: "#10b981",
    accent3: "#f59e0b",
    ink: "#f8fafc",
    cardBg: "rgba(15, 23, 42, 0.80)",
    isLight: false,
  },
};

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function getEffectiveTimings(scene: SceneDescriptor): WordTiming[] {
  if (scene.word_timings && scene.word_timings.length > 0) {
    return scene.word_timings;
  }
  const words = scene.narration.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const span = Math.max(0.5, scene.end_sec - scene.start_sec);
  const step = span / words.length;
  return words.map((word, idx) => ({
    word,
    start_sec: scene.start_sec + idx * step,
    end_sec: scene.start_sec + (idx + 1) * step,
  }));
}

export const CanvasVideoPlayer: React.FC<CanvasVideoPlayerProps> = ({
  project,
  seekToSec,
  onTimeUpdate,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameTsRef = useRef<number>(0);
  const currentTimeRef = useRef<number>(0);
  const spokenSceneIdxRef = useRef<number>(-1);
  const chimeSceneIdxRef = useRef<number>(-1);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  // WebAudio ambient synthesizer refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const padGainRef = useRef<GainNode | null>(null);
  const padOscsRef = useRef<OscillatorNode[]>([]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [ambientEnabled, setAmbientEnabled] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [recordStatus, setRecordStatus] = useState<string | null>(null);

  const isPortrait = project.aspect_ratio === "9:16";
  const canvasWidth = isPortrait ? 720 : 1280;
  const canvasHeight = isPortrait ? 1280 : 720;
  const totalDuration = Math.max(1, project.duration_sec || 1);

  const activeScene = useMemo(() => {
    return (
      project.scenes.find((s) => currentTime >= s.start_sec && currentTime < s.end_sec) ??
      project.scenes[project.scenes.length - 1] ??
      null
    );
  }, [project.scenes, currentTime]);

  const stopSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    spokenSceneIdxRef.current = -1;
  }, []);

  const speakScene = useCallback(
    (scene: SceneDescriptor) => {
      if (!voiceEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(scene.narration);
      utter.rate = project.voice_id === "ta_shishyan" ? 0.88 : 1.02;
      utter.pitch = project.voice_id === "am_fenrir" ? 0.86 : project.voice_id.startsWith("bf_") || project.voice_id.startsWith("af_") ? 1.12 : 0.98;
      window.speechSynthesis.speak(utter);
    },
    [voiceEnabled, project.voice_id]
  );

  const ensureAudioEngine = useCallback((): AudioContext | null => {
    if (typeof window === "undefined") return null;
    try {
      if (!audioCtxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        const ctx = new AudioCtx();

        const lowpass = ctx.createBiquadFilter();
        lowpass.type = "lowpass";
        lowpass.frequency.value = 620;
        lowpass.Q.value = 0.7;

        const padGain = ctx.createGain();
        padGain.gain.value = 0.0001;

        lowpass.connect(padGain);
        padGain.connect(ctx.destination);

        // Harmonic drone pad: root (C3) + fifth (G3) + octave (C4)
        const voices: Array<{ freq: number; type: OscillatorType; detune: number }> = [
          { freq: 130.81, type: "sine", detune: -3 },
          { freq: 196.0, type: "triangle", detune: 2 },
          { freq: 261.63, type: "sine", detune: 4 },
        ];
        const oscs = voices.map((v) => {
          const osc = ctx.createOscillator();
          osc.type = v.type;
          osc.frequency.value = v.freq;
          osc.detune.value = v.detune;
          osc.connect(lowpass);
          osc.start();
          return osc;
        });

        audioCtxRef.current = ctx;
        padGainRef.current = padGain;
        padOscsRef.current = oscs;
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }, []);

  const syncAmbientPlayback = useCallback(
    (shouldPlay: boolean) => {
      try {
        if (shouldPlay) {
          const ctx = ensureAudioEngine();
          if (!ctx || !padGainRef.current) return;
          if (ctx.state === "suspended") {
            void ctx.resume().catch(() => {});
          }
          padGainRef.current.gain.setTargetAtTime(0.04, ctx.currentTime, 0.22);
        } else if (audioCtxRef.current && padGainRef.current) {
          const ctx = audioCtxRef.current;
          padGainRef.current.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
          if (ctx.state === "running") {
            void ctx.suspend().catch(() => {});
          }
        }
      } catch {
        // Ignore WebAudio autoplay or state exceptions
      }
    },
    [ensureAudioEngine]
  );

  const playTransitionChime = useCallback(
    (sceneIdx: number) => {
      if (!ambientEnabled) return;
      try {
        const ctx = ensureAudioEngine();
        if (!ctx || ctx.state !== "running") return;
        const notes = [523.25, 587.33, 659.25, 783.99, 880.0];
        const freq = notes[sceneIdx % notes.length];
        const osc = ctx.createOscillator();
        const chimeGain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        chimeGain.gain.setValueAtTime(0.0001, ctx.currentTime);
        chimeGain.gain.linearRampToValueAtTime(0.032, ctx.currentTime + 0.025);
        chimeGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.65);
        osc.connect(chimeGain);
        chimeGain.connect(ctx.destination);
        osc.onended = () => {
          try {
            osc.disconnect();
            chimeGain.disconnect();
          } catch {
            // ignore
          }
        };
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.68);
      } catch {
        // Ignore WebAudio autoplay restrictions
      }
    },
    [ambientEnabled, ensureAudioEngine]
  );

  const closeAudioEngine = useCallback(() => {
    try {
      padOscsRef.current.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // ignore
        }
      });
      padOscsRef.current = [];
      padGainRef.current = null;
      if (audioCtxRef.current) {
        const ctx = audioCtxRef.current;
        audioCtxRef.current = null;
        if (ctx.state !== "closed") {
          void ctx.close().catch(() => {});
        }
      }
    } catch {
      // ignore
    }
  }, []);

  // Keep WebAudio ambient pad synchronized with play/pause and toggle state
  useEffect(() => {
    syncAmbientPlayback(isPlaying && ambientEnabled);
  }, [isPlaying, ambientEnabled, syncAmbientPlayback]);

  // Stop speech & reset on project change, close AudioContext on unmount
  useEffect(() => {
    setIsPlaying(false);
    currentTimeRef.current = 0;
    setCurrentTime(0);
    chimeSceneIdxRef.current = -1;
    onTimeUpdate?.(0);
    stopSpeech();
    syncAmbientPlayback(false);
    return () => {
      stopSpeech();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [project.id, stopSpeech, syncAmbientPlayback, onTimeUpdate]);

  useEffect(() => {
    return () => {
      closeAudioEngine();
    };
  }, [closeAudioEngine]);

  const renderFrame = useCallback(
    (timeSec: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;
      const scenes = project.scenes;
      const scene =
        scenes.find((s) => timeSec >= s.start_sec && timeSec < s.end_sec) ??
        scenes[scenes.length - 1];

      if (!scene) return;

      const sceneDur = Math.max(0.5, scene.end_sec - scene.start_sec);
      const localT = Math.max(0, Math.min(1, (timeSec - scene.start_sec) / sceneDur));
      const baseStyle = STYLE_PALETTES[project.style] ?? STYLE_PALETTES.paper_billions;
      const accentA = scene.palette?.[0] ?? baseStyle.accent1;
      const accentB = scene.palette?.[1] ?? baseStyle.accent2;
      const accentC = scene.palette?.[2] ?? baseStyle.accent3;

      ctx.save();
      ctx.clearRect(0, 0, w, h);

      // Camera motion transform
      let camScale = 1;
      let camX = 0;
      let camY = 0;
      if (scene.motion_vector === "push_in") {
        camScale = 1 + 0.06 * localT;
      } else if (scene.motion_vector === "pan_left") {
        camScale = 1.05;
        camX = (0.5 - localT) * 32;
      } else if (scene.motion_vector === "pan_right") {
        camScale = 1.05;
        camX = (localT - 0.5) * 32;
      } else if (scene.motion_vector === "whip_pan") {
        const whip = localT < 0.14 ? Math.sin((localT / 0.14) * Math.PI) * 55 : 0;
        camX = whip;
        camScale = 1.03;
      }

      // 1. Style Background Layer
      const grad = ctx.createLinearGradient(0, 0, w * 0.4, h);
      grad.addColorStop(0, baseStyle.bgTop);
      grad.addColorStop(1, baseStyle.bgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w / 2 + camX, h / 2 + camY);
      ctx.scale(camScale, camScale);
      ctx.translate(-w / 2, -h / 2);

      if (project.style === "paper_billions") {
        // Layered vibrant paper-cut hills with soft drop shadows
        ctx.shadowColor = "rgba(2, 6, 23, 0.35)";
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = -6;

        ctx.fillStyle = accentB;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.72);
        ctx.bezierCurveTo(w * 0.3, h * 0.56, w * 0.65, h * 0.84, w, h * 0.64);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = accentA;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.84);
        ctx.bezierCurveTo(w * 0.35, h * 0.7, w * 0.75, h * 0.92, w, h * 0.78);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();

        // Warm sunburst ring
        ctx.shadowBlur = 0;
        ctx.fillStyle = "rgba(253, 224, 71, 0.22)";
        ctx.beginPath();
        ctx.arc(w * 0.8, h * 0.24, Math.min(w, h) * (0.14 + 0.02 * Math.sin(timeSec * 2)), 0, Math.PI * 2);
        ctx.fill();
      } else if (project.style === "slate_blueprint") {
        ctx.strokeStyle = "rgba(16, 185, 129, 0.12)";
        ctx.lineWidth = 1;
        const grid = 48;
        for (let x = 0; x <= w; x += grid) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
        for (let y = 0; y <= h; y += grid) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
        ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
        ctx.lineWidth = 2;
        ctx.strokeRect(44, 44, w - 88, h - 88);
      } else if (project.style === "cinematic_noir") {
        // Spotlight beam
        const spot = ctx.createRadialGradient(w * 0.5, h * 0.32, 20, w * 0.5, h * 0.38, w * 0.6);
        spot.addColorStop(0, "rgba(245, 158, 11, 0.28)");
        spot.addColorStop(0.5, "rgba(245, 158, 11, 0.07)");
        spot.addColorStop(1, "rgba(2, 6, 23, 0.85)");
        ctx.fillStyle = spot;
        ctx.fillRect(0, 0, w, h);
      } else if (project.style === "watercolor_storybook") {
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = i % 2 === 0 ? "rgba(244, 114, 182, 0.16)" : "rgba(52, 211, 153, 0.16)";
          ctx.beginPath();
          const cx = w * ((i * 0.21 + 0.1) % 1);
          const cy = h * ((i * 0.19 + 0.25 + Math.sin(timeSec + i) * 0.03) % 1);
          ctx.arc(cx, cy, Math.min(w, h) * 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (project.style === "anime_cel") {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
        ctx.lineWidth = 3;
        for (let i = 0; i < 14; i++) {
          const offset = ((timeSec * 160 + i * 110) % (w + 300)) - 150;
          ctx.beginPath();
          ctx.moveTo(offset, 0);
          ctx.lineTo(offset - 180, h);
          ctx.stroke();
        }
      } else if (project.style === "whiteboard_sketch") {
        // Subtle dot-grid paper
        ctx.fillStyle = "rgba(100, 116, 139, 0.22)";
        for (let x = 32; x < w; x += 36) {
          for (let y = 32; y < h; y += 36) {
            ctx.fillRect(x, y, 2, 2);
          }
        }
      } else if (project.style === "3d_diorama") {
        // Isometric plinth grid
        ctx.fillStyle = "rgba(168, 85, 247, 0.16)";
        ctx.beginPath();
        ctx.moveTo(w * 0.5, h * 0.28);
        ctx.lineTo(w * 0.82, h * 0.5);
        ctx.lineTo(w * 0.5, h * 0.72);
        ctx.lineTo(w * 0.18, h * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(16, 185, 129, 0.45)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Floating ambient particles (non-whiteboard)
      if (project.style !== "whiteboard_sketch") {
        for (let i = 0; i < 14; i++) {
          const px = ((i * 193 + timeSec * (18 + (i % 4) * 6)) % (w + 40)) - 20;
          const py = ((i * 137 + Math.sin(timeSec * 1.4 + i) * 35) % h + h) % h;
          ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.22)" : "rgba(251,191,36,0.24)";
          ctx.beginPath();
          ctx.arc(px, py, 2.5 + (i % 3), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Format & Geometry Layer
      const cx = w / 2;
      const cy = isPortrait ? h * 0.44 : h * 0.46;
      const stageRadius = Math.min(w, h) * 0.22;

      if (project.format === "animated_podcast" || scene.motion_vector === "podcast_split" || scene.geometry_kind === "dialogue") {
        // 2-Host Split Cards + Audio-Reactive Dual Waveforms
        const cardW = isPortrait ? w * 0.8 : w * 0.36;
        const cardH = isPortrait ? h * 0.19 : h * 0.44;
        const leftX = isPortrait ? w * 0.1 : w * 0.11;
        const leftY = isPortrait ? h * 0.18 : h * 0.22;
        const rightX = isPortrait ? w * 0.1 : w * 0.53;
        const rightY = isPortrait ? h * 0.41 : h * 0.22;

        const hosts = [
          { x: leftX, y: leftY, name: project.character_name || "Host A", color: accentA, active: Math.floor(timeSec / 3) % 2 === 0 },
          { x: rightX, y: rightY, name: "Co-Host B", color: accentB, active: Math.floor(timeSec / 3) % 2 === 1 },
        ];

        hosts.forEach((host, hIdx) => {
          ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
          drawRoundedRect(ctx, host.x, host.y, cardW, cardH, 20);
          ctx.fill();
          ctx.lineWidth = host.active ? 3 : 1.5;
          ctx.strokeStyle = host.active ? host.color : "rgba(148, 163, 184, 0.35)";
          ctx.stroke();

          // Avatar circle
          const avR = Math.min(cardW, cardH) * 0.22;
          const avX = host.x + cardW * 0.22;
          const avY = host.y + cardH * 0.5;
          ctx.fillStyle = host.color;
          ctx.beginPath();
          ctx.arc(avX, avY, avR, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#0f172a";
          ctx.font = `700 ${Math.round(avR * 0.75)}px Inter, sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(host.name.slice(0, 2).toUpperCase(), avX, avY);

          // Host label
          ctx.fillStyle = "#f8fafc";
          ctx.font = `600 ${isPortrait ? 18 : 20}px Inter, sans-serif`;
          ctx.textAlign = "left";
          ctx.fillText(host.name, host.x + cardW * 0.42, host.y + cardH * 0.28);

          // Waveform bars
          const bars = 18;
          const waveStartX = host.x + cardW * 0.42;
          const waveW = cardW * 0.5;
          const barW = waveW / bars - 3;
          for (let b = 0; b < bars; b++) {
            const amp = host.active
              ? 0.25 + 0.75 * Math.abs(Math.sin(timeSec * 9 + b * 0.65 + hIdx * 2))
              : 0.14;
            const bh = cardH * 0.34 * amp;
            ctx.fillStyle = host.active ? host.color : "rgba(148, 163, 184, 0.4)";
            drawRoundedRect(
              ctx,
              waveStartX + b * (barW + 3),
              host.y + cardH * 0.65 - bh / 2,
              barW,
              bh,
              3
            );
            ctx.fill();
          }
        });
      } else if (project.format === "whiteboard" || project.style === "whiteboard_sketch" || scene.geometry_kind === "sketch") {
        // Progressive hand-drawn stroke drawing
        const drawT = Math.min(1, localT * 1.25);
        ctx.strokeStyle = baseStyle.isLight ? "#0f172a" : "#f8fafc";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // Progressively revealed box + curved arrow + concept nodes
        const boxW = w * 0.52;
        const boxH = h * 0.32;
        const bx = cx - boxW / 2;
        const by = cy - boxH / 2;

        ctx.beginPath();
        const seg1 = Math.min(1, drawT * 3);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + boxW * seg1, by);
        if (drawT > 0.33) {
          const seg2 = Math.min(1, (drawT - 0.33) * 3);
          ctx.lineTo(bx + boxW, by + boxH * seg2);
        }
        if (drawT > 0.66) {
          const seg3 = Math.min(1, (drawT - 0.66) * 3);
          ctx.lineTo(bx + boxW * (1 - seg3), by + boxH);
        }
        ctx.stroke();

        // Sketch nodes inside
        for (let n = 0; n < 3; n++) {
          const nodeT = Math.max(0, Math.min(1, (drawT - n * 0.25) * 3));
          if (nodeT > 0) {
            const nx = bx + boxW * (0.2 + n * 0.3);
            const ny = cy;
            ctx.strokeStyle = n === 1 ? accentB : accentA;
            ctx.beginPath();
            ctx.arc(nx, ny, 34, 0, Math.PI * 2 * nodeT);
            ctx.stroke();
          }
        }

        // Marker nib cursor
        const nibX = bx + boxW * drawT;
        const nibY = by + Math.sin(drawT * Math.PI * 4) * 28 + boxH * 0.5;
        ctx.fillStyle = "#10b981";
        ctx.beginPath();
        ctx.arc(nibX, nibY, 7, 0, Math.PI * 2);
        ctx.fill();
      } else if (scene.geometry_kind === "chart") {
        // Animated rising bars + trend line
        const barCount = 6;
        const chartW = w * 0.54;
        const chartH = h * 0.32;
        const startX = cx - chartW / 2;
        const baseY = cy + chartH / 2;
        const bw = chartW / barCount - 16;

        for (let i = 0; i < barCount; i++) {
          const targetH = chartH * (0.26 + 0.13 * i);
          const anim = Math.min(1, localT * 2.2 - i * 0.09);
          const curH = Math.max(8, targetH * Math.max(0, anim));
          ctx.fillStyle = i === barCount - 1 ? accentC : i % 2 === 0 ? accentB : accentA;
          drawRoundedRect(ctx, startX + i * (bw + 16), baseY - curH, bw, curH, 8);
          ctx.fill();
        }
      } else if (scene.geometry_kind === "timeline") {
        const lineW = w * 0.66;
        const lx = cx - lineW / 2;
        ctx.strokeStyle = "rgba(255,255,255,0.28)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(lx, cy);
        ctx.lineTo(lx + lineW, cy);
        ctx.stroke();

        ctx.strokeStyle = accentB;
        ctx.beginPath();
        ctx.moveTo(lx, cy);
        ctx.lineTo(lx + lineW * Math.min(1, localT * 1.4), cy);
        ctx.stroke();

        for (let m = 0; m < 4; m++) {
          const mx = lx + (lineW * m) / 3;
          const active = localT >= m * 0.25;
          ctx.fillStyle = active ? accentC : "#334155";
          ctx.beginPath();
          ctx.arc(mx, cy, active ? 16 : 10, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Orbit / Architecture / AI Avatar centerpiece
        ctx.strokeStyle = accentB;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, stageRadius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = accentA;
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.arc(cx, cy, stageRadius * 1.32, timeSec * 0.8, timeSec * 0.8 + Math.PI * 1.65);
        ctx.stroke();
        ctx.setLineDash([]);

        // Center emblem
        ctx.fillStyle = baseStyle.cardBg;
        ctx.beginPath();
        ctx.arc(cx, cy, stageRadius * 0.72, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = accentC;
        ctx.font = `800 ${isPortrait ? 30 : 34}px Inter, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const badgeLabel = project.character_name
          ? project.character_name.slice(0, 14).toUpperCase()
          : `SCENE ${scene.index + 1}`;
        ctx.fillText(badgeLabel, cx, cy);
      }

      // Scene Title Header Card (clean, unobtrusive)
      ctx.restore(); // reset camera transform

      // Top Left minimal scene title pill
      const titleText = `${scene.index + 1}/${scenes.length} · ${scene.title}`;
      ctx.font = `600 ${isPortrait ? 18 : 20}px Inter, sans-serif`;
      const titleMetrics = ctx.measureText(titleText);
      const pillW = Math.min(w - 64, titleMetrics.width + 34);
      ctx.fillStyle = baseStyle.cardBg;
      drawRoundedRect(ctx, 28, 28, pillW, 42, 12);
      ctx.fill();
      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(titleText, 45, 49, pillW - 34);

      // 3. Transient ~2s Stamp (only visible during stamp window)
      if (scene.transient_stamp) {
        const sStart = scene.stamp_start_sec ?? scene.start_sec + 0.25;
        const sEnd = scene.stamp_end_sec ?? Math.min(scene.end_sec, sStart + 2.0);
        if (timeSec >= sStart && timeSec <= sEnd) {
          const stampAge = timeSec - sStart;
          const popScale = stampAge < 0.2 ? 0.8 + (stampAge / 0.2) * 0.25 : 1;
          ctx.save();
          ctx.translate(w / 2, isPortrait ? h * 0.2 : h * 0.17);
          ctx.scale(popScale, popScale);
          ctx.font = `800 ${isPortrait ? 32 : 36}px Inter, sans-serif`;
          const tw = ctx.measureText(scene.transient_stamp).width;
          const sw = Math.min(w - 80, tw + 52);
          ctx.fillStyle = "#f59e0b";
          drawRoundedRect(ctx, -sw / 2, -28, sw, 56, 14);
          ctx.fill();
          ctx.fillStyle = "#020617";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(scene.transient_stamp, 0, 1, sw - 28);
          ctx.restore();
        }
      }

      // 4. Live Karaoke Caption Pill
      const timings = getEffectiveTimings(scene);
      if (timings.length > 0) {
        let activeIdx = timings.findIndex((wt) => timeSec >= wt.start_sec && timeSec <= wt.end_sec);
        if (activeIdx === -1) {
          activeIdx = timings.findIndex((wt) => wt.start_sec > timeSec);
          activeIdx = activeIdx === -1 ? timings.length - 1 : Math.max(0, activeIdx - 1);
        }

        const windowSize = isPortrait ? 5 : 8;
        const winStart = Math.floor(activeIdx / windowSize) * windowSize;
        const visibleWords = timings.slice(winStart, winStart + windowSize);

        const capFontSize = isPortrait ? 28 : 30;
        ctx.font = `700 ${capFontSize}px Inter, sans-serif`;
        const spaces = 10;
        const totalLineWidth = visibleWords.reduce(
          (acc, wt) => acc + ctx.measureText(wt.word).width + spaces,
          0
        );
        const capBoxW = Math.min(w - 64, totalLineWidth + 44);
        const capBoxH = 62;
        const capX = (w - capBoxW) / 2;
        const capY = h - (isPortrait ? 136 : 96);

        ctx.fillStyle = "rgba(2, 6, 23, 0.86)";
        drawRoundedRect(ctx, capX, capY, capBoxW, capBoxH, 16);
        ctx.fill();
        ctx.strokeStyle = "rgba(16, 185, 129, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        let cursorX = (w - Math.min(totalLineWidth - spaces, capBoxW - 36)) / 2;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        visibleWords.forEach((wt, idx) => {
          const globalIdx = winStart + idx;
          const isCurrent = globalIdx === activeIdx;
          const isPast = globalIdx < activeIdx;
          ctx.fillStyle = isCurrent ? "#10b981" : isPast ? "#f8fafc" : "#94a3b8";
          ctx.fillText(wt.word, cursorX, capY + capBoxH / 2);
          cursorX += ctx.measureText(wt.word).width + spaces;
        });
      }

      ctx.restore();
    },
    [project, isPortrait]
  );

  // Initial static render whenever project or time changes while paused
  useEffect(() => {
    renderFrame(currentTime);
  }, [currentTime, renderFrame]);

  // 60fps animation loop when playing
  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    lastFrameTsRef.current = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastFrameTsRef.current) / 1000);
      lastFrameTsRef.current = now;

      const nextTime = currentTimeRef.current + dt;
      if (nextTime >= totalDuration) {
        currentTimeRef.current = totalDuration;
        setCurrentTime(totalDuration);
        onTimeUpdate?.(totalDuration);
        renderFrame(totalDuration);
        setIsPlaying(false);
        stopSpeech();
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
          mediaRecorderRef.current.stop();
        }
        return;
      }

      currentTimeRef.current = nextTime;
      setCurrentTime(nextTime);
      onTimeUpdate?.(nextTime);
      renderFrame(nextTime);

      // Trigger speech synthesis & soft transition chime when entering a new scene
      const scene = project.scenes.find((s) => nextTime >= s.start_sec && nextTime < s.end_sec);
      if (scene) {
        if (scene.index !== spokenSceneIdxRef.current) {
          spokenSceneIdxRef.current = scene.index;
          speakScene(scene);
        }
        if (scene.index !== chimeSceneIdxRef.current) {
          chimeSceneIdxRef.current = scene.index;
          playTransitionChime(scene.index);
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [
    isPlaying,
    totalDuration,
    project.scenes,
    renderFrame,
    speakScene,
    stopSpeech,
    playTransitionChime,
    onTimeUpdate,
  ]);

  const handleSeek = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(totalDuration, val));
      currentTimeRef.current = clamped;
      setCurrentTime(clamped);
      onTimeUpdate?.(clamped);
      renderFrame(clamped);
      stopSpeech();
      const scene = project.scenes.find((s) => clamped >= s.start_sec && clamped < s.end_sec);
      chimeSceneIdxRef.current = scene ? scene.index : -1;
      if (isPlaying && scene) {
        spokenSceneIdxRef.current = scene.index;
        speakScene(scene);
      }
    },
    [totalDuration, project.scenes, isPlaying, renderFrame, speakScene, stopSpeech, onTimeUpdate]
  );

  const handleSeekRef = useRef(handleSeek);
  handleSeekRef.current = handleSeek;

  // External seek synchronization from VideoStudio timeline
  useEffect(() => {
    if (seekToSec !== null && seekToSec !== undefined && Number.isFinite(seekToSec)) {
      handleSeekRef.current(seekToSec);
    }
  }, [seekToSec]);

  const togglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      stopSpeech();
      syncAmbientPlayback(false);
    } else {
      if (currentTimeRef.current >= totalDuration - 0.05) {
        currentTimeRef.current = 0;
        setCurrentTime(0);
        onTimeUpdate?.(0);
      }
      spokenSceneIdxRef.current = -1;
      chimeSceneIdxRef.current = -1;
      if (ambientEnabled) {
        syncAmbientPlayback(true);
      }
      setIsPlaying(true);
    }
  };

  const handleExportWebm = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (typeof MediaRecorder === "undefined" || !canvas.captureStream) {
      setRecordStatus("MediaRecorder / captureStream is not supported in this browser.");
      return;
    }

    if (isRecording && mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
      setIsPlaying(false);
      stopSpeech();
      return;
    }

    const stream = canvas.captureStream(30);
    const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm";
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks: BlobPart[] = [];

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = () => {
      setIsRecording(false);
      setRecordStatus("WebM captured & downloaded.");
      const blob = new Blob(chunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${project.id}.webm`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    };

    mediaRecorderRef.current = recorder;
    currentTimeRef.current = 0;
    setCurrentTime(0);
    spokenSceneIdxRef.current = -1;
    setIsRecording(true);
    setRecordStatus("Recording canvas @ 30fps… click again to finish early.");
    recorder.start(250);
    setIsPlaying(true);
  };

  return (
    <div className="studio-card overflow-hidden p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2 w-2 rounded-full bg-teal-600" />
            <h3 className="text-sm font-semibold text-slate-900">{project.title}</h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-600">
            {project.aspect_ratio} · {project.format.replace(/_/g, " ")} ·{" "}
            {project.style.replace(/_/g, " ")} · {project.scenes.length} scenes
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              downloadTextFile(
                `${project.id}.openreel.json`,
                JSON.stringify(project.openreel_project, null, 2),
                "application/json"
              )
            }
            className="studio-btn-secondary px-2.5 py-1.5 text-xs"
            title="Download OpenReel Video v1.2.0 project"
          >
            <FileJson className="h-3.5 w-3.5 text-teal-600" />
            .openreel.json
          </button>
          <button
            type="button"
            onClick={() => downloadTextFile(`${project.id}.srt`, project.srt_content)}
            className="studio-btn-secondary px-2.5 py-1.5 text-xs"
          >
            <FileText className="h-3.5 w-3.5 text-amber-600" />
            .srt
          </button>
          <button
            type="button"
            onClick={() =>
              downloadTextFile(`colab_l4_render_${project.id}.py`, project.colab_l4_script)
            }
            className="studio-btn-secondary px-2.5 py-1.5 text-xs"
          >
            <FileCode2 className="h-3.5 w-3.5 text-sky-600" />
            colab_l4_render.py
          </button>
          <button
            type="button"
            onClick={handleExportWebm}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
              isRecording
                ? "bg-rose-600 text-white hover:bg-rose-500"
                : "border border-teal-200 bg-teal-50/70 text-teal-700 hover:bg-teal-100/80"
            }`}
          >
            <Film className="h-3.5 w-3.5" />
            {isRecording ? "Stop & Save .webm" : "Export .webm"}
          </button>
        </div>
      </div>

      {/* Canvas Stage */}
      <div className="relative flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-2">
        <canvas
          ref={canvasRef}
          width={canvasWidth}
          height={canvasHeight}
          className={`rounded-lg shadow-lg ${
            isPortrait ? "max-h-[500px] w-auto" : "aspect-video w-full max-w-4xl"
          }`}
        />
      </div>

      {/* Transport & Scrubber */}
      <div className="mt-3 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
        <div className="relative flex items-center gap-3">
          <button
            type="button"
            onClick={togglePlay}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-600 text-white shadow-sm transition hover:bg-teal-500"
            aria-label={isPlaying ? "Pause preview" : "Play preview"}
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={() => handleSeek(0)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
            title="Restart"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <div className="relative flex-1">
            <input
              type="range"
              min={0}
              max={totalDuration}
              step={0.05}
              value={currentTime}
              onChange={(e) => handleSeek(parseFloat(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-teal-600"
            />
            <div className="mt-1 flex items-center justify-between text-[11px] font-mono text-slate-600">
              <span>{formatClock(currentTime)}</span>
              {activeScene && (
                <span className="truncate px-2 font-sans font-medium text-slate-800">
                  Scene {activeScene.index + 1}: {activeScene.title}
                </span>
              )}
              <span>{formatClock(totalDuration)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              const next = !voiceEnabled;
              setVoiceEnabled(next);
              if (!next) stopSpeech();
            }}
            className={`flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition ${
              voiceEnabled
                ? "border-emerald-200 bg-emerald-50/70 text-emerald-700"
                : "border-slate-300 bg-white text-slate-600 hover:text-slate-900"
            }`}
            title="Toggle Web Speech preview voiceover"
          >
            {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            <span className="hidden sm:inline">Voiceover</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !ambientEnabled;
              setAmbientEnabled(next);
              syncAmbientPlayback(isPlaying && next);
            }}
            className={`flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition ${
              ambientEnabled
                ? "border-amber-200 bg-amber-50/70 text-amber-700"
                : "border-slate-300 bg-white text-slate-600 hover:text-slate-900"
            }`}
            title="Toggle procedural WebAudio ambient soundtrack"
          >
            <Music className="h-4 w-4" />
            <span className="hidden sm:inline">Ambient Music</span>
          </button>
        </div>

        {recordStatus && (
          <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-1.5 text-xs text-amber-800">
            <Download className="h-3.5 w-3.5 shrink-0 text-amber-700" />
            <span>{recordStatus}</span>
          </div>
        )}
      </div>
    </div>
  );
};
