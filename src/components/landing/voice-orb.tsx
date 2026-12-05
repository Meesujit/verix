"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2, VolumeX, Square } from "lucide-react";
import { cn } from "cn";

type Status = "idle" | "loading" | "speaking" | "blocked" | "error";

const STATUS_LABEL: Record<Status, string> = {
  idle: "Tap to hear this",
  loading: "Reading the label…",
  speaking: "Speaking…",
  blocked: "Tap to enable sound",
  error: "Couldn't load audio — tap to retry",
};

interface VoiceOrbProps {
  /** The answer text to synthesize. */
  text: string;
  /** Changes whenever a new answer arrives; also keys autoplay-once and reveal reset. */
  answerId: string;
  /** Called with playback progress (0–1) so the parent can sync a text reveal to it. */
  onProgress?: (fraction: number) => void;
  className?: string;
}

export function VoiceOrb({ text, answerId, onProgress, className }: VoiceOrbProps) {
  const [status, setStatus] = useState<Status>("idle");
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);
  const cachedIdRef = useRef<string | null>(null);
  const playedIdsRef = useRef<Set<string>>(new Set());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const onProgressRef = useRef(onProgress);
  const textRef = useRef(text);

  useEffect(() => {
    onProgressRef.current = onProgress;
    textRef.current = text;
  });

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const ensureAnalyser = useCallback((audio: HTMLAudioElement) => {
    if (!audioCtxRef.current) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new Ctx();
    }
    const ctx = audioCtxRef.current;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.75;
    const source = ctx.createMediaElementSource(audio);
    source.connect(analyser);
    analyser.connect(ctx.destination);
    return analyser;
  }, []);

  const loadAndPlay = useCallback(
    async (id: string) => {
      setStatus("loading");
      try {
        const res = await fetch("/api/speak", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: textRef.current }),
        });
        if (!res.ok) throw new Error("Speech generation failed.");
        const blob = await res.blob();

        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        urlRef.current = URL.createObjectURL(blob);

        const audio = new Audio(urlRef.current);
        audioRef.current = audio;
        cachedIdRef.current = id;

        audio.addEventListener("ended", () => {
          setStatus("idle");
          onProgressRef.current?.(1);
        });
        audio.addEventListener("error", () => setStatus("error"));
        audio.addEventListener("timeupdate", () => {
          if (audio.duration) onProgressRef.current?.(Math.min(1, audio.currentTime / audio.duration));
        });

        analyserRef.current = ensureAnalyser(audio);

        try {
          if (audioCtxRef.current?.state === "suspended") await audioCtxRef.current.resume();
          await audio.play();
          setStatus("speaking");
        } catch {
          setStatus("blocked");
        }
      } catch {
        setStatus("error");
        onProgressRef.current?.(1);
      }
    },
    [ensureAnalyser]
  );

  // New answer: stop any current playback, reset reveal, auto-narrate once. Deliberately
  // resets local state on prop change rather than remounting via `key`, since playedIdsRef
  // must persist across answers to track which ones already auto-played.
  useEffect(() => {
    audioRef.current?.pause();
    setStatus("idle"); // eslint-disable-line react-hooks/set-state-in-effect
    onProgressRef.current?.(0);
    if (!playedIdsRef.current.has(answerId)) {
      playedIdsRef.current.add(answerId);
      void loadAndPlay(answerId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answerId]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  async function handleClick() {
    if (status === "speaking") {
      audioRef.current?.pause();
      setStatus("idle");
      return;
    }
    if ((status === "idle" || status === "blocked") && audioRef.current && cachedIdRef.current === answerId) {
      try {
        if (audioCtxRef.current?.state === "suspended") await audioCtxRef.current.resume();
        audioRef.current.currentTime = status === "idle" && audioRef.current.ended ? 0 : audioRef.current.currentTime;
        await audioRef.current.play();
        setStatus("speaking");
      } catch {
        setStatus("blocked");
      }
      return;
    }
    void loadAndPlay(answerId);
  }

  // Audio-reactive canvas: real analyser data drives the bars, only while actually speaking
  // and only when the visitor hasn't asked for reduced motion.
  useEffect(() => {
    if (status !== "speaking" || reducedMotion || !analyserRef.current || !canvasRef.current) return;
    const analyser = analyserRef.current;
    const canvas = canvasRef.current;
    const context2d = canvas.getContext("2d");
    if (!context2d) return;

    const dpr = window.devicePixelRatio || 1;
    const size = canvas.clientWidth;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    context2d.scale(dpr, dpr);

    const data = new Uint8Array(analyser.frequencyBinCount);
    const bars = 40;

    function draw() {
      analyser.getByteFrequencyData(data);
      context2d!.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;
      let sum = 0;

      for (let i = 0; i < bars; i++) {
        const idx = Math.floor((i / bars) * data.length);
        const v = data[idx] / 255;
        sum += v;
        const angle = (i / bars) * Math.PI * 2;
        const inner = size * 0.27;
        const len = size * 0.17 * v + size * 0.01;
        const x1 = cx + Math.cos(angle) * inner;
        const y1 = cy + Math.sin(angle) * inner;
        const x2 = cx + Math.cos(angle) * (inner + len);
        const y2 = cy + Math.sin(angle) * (inner + len);
        context2d!.strokeStyle = i % 2 === 0 ? "oklch(0.8 0.15 195 / 85%)" : "oklch(0.64 0.17 280 / 75%)";
        context2d!.lineWidth = 2.5;
        context2d!.lineCap = "round";
        context2d!.beginPath();
        context2d!.moveTo(x1, y1);
        context2d!.lineTo(x2, y2);
        context2d!.stroke();
      }

      const avg = sum / bars;
      const coreR = size * (0.2 + avg * 0.09);
      const grad = context2d!.createRadialGradient(cx, cy, 0, cx, cy, coreR);
      grad.addColorStop(0, "oklch(0.85 0.15 195 / 95%)");
      grad.addColorStop(1, "oklch(0.6 0.16 280 / 35%)");
      context2d!.fillStyle = grad;
      context2d!.beginPath();
      context2d!.arc(cx, cy, coreR, 0, Math.PI * 2);
      context2d!.fill();

      rafRef.current = requestAnimationFrame(draw);
    }

    draw();
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [status, reducedMotion]);

  const Icon = status === "speaking" ? Square : status === "blocked" || status === "error" ? VolumeX : Volume2;

  return (
    <div className={cn("flex flex-col items-center gap-2", className)}>
      <button
        type="button"
        onClick={handleClick}
        aria-label={STATUS_LABEL[status]}
        className={cn(
          "relative flex size-20 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          status === "error"
            ? "border-destructive/40 bg-destructive/10"
            : "border-primary/30 bg-primary/5 hover:border-primary/50"
        )}
      >
        {status === "idle" && (
          <span className="orb-idle absolute inset-3 rounded-full bg-gradient-to-br from-primary/70 to-chart-2/50 blur-[2px]" />
        )}
        {status === "loading" && (
          <>
            <span className="orb-think-ring absolute inset-2 rounded-full border-2 border-dashed border-primary/60" />
            <span className="orb-glow-pulse absolute inset-4 rounded-full bg-gradient-to-br from-primary/60 to-chart-2/40" />
          </>
        )}
        {status === "speaking" && reducedMotion && (
          <span className="orb-glow-pulse absolute inset-3 rounded-full bg-gradient-to-br from-primary to-chart-2/70" />
        )}
        {status === "speaking" && !reducedMotion && (
          <canvas ref={canvasRef} className="absolute inset-0 size-full" />
        )}
        {(status === "blocked" || status === "error") && (
          <span
            className={cn(
              "absolute inset-3 rounded-full",
              status === "error" ? "bg-destructive/20" : "orb-glow-pulse bg-gradient-to-br from-primary/50 to-chart-2/30"
            )}
          />
        )}
        <Icon className="relative z-10 size-5 text-foreground/90" />
      </button>
      <span className="text-xs text-muted-foreground">{STATUS_LABEL[status]}</span>
    </div>
  );
}
