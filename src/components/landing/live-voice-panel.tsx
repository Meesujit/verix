"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TokenSource } from "livekit-client";
import type { TrackReference } from "@livekit/components-core";
import { RoomAudioRenderer, useAgent, useSession, useSessionMessages } from "@livekit/components-react";
import { Mic, PhoneOff, Loader2, BookOpenText, AlertTriangle, RefreshCw, MessageSquare } from "lucide-react";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";

const CITATIONS_TOPIC = "verix-citations";

// A citation that touches one of these sections is treated as a signal the turn may warrant
// an "escalate to clinician" badge -- these are real content flags already returned by the FDA
// label lookup, not a guess at the model's own wording.
const RISKY_SECTIONS = new Set(["boxed_warning", "contraindications", "pregnancy"]);

function formatElapsed(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

interface LabelSection {
  section: string;
  label: string;
  text: string;
}

interface Citation {
  drugName: string;
  found: boolean;
  sections: LabelSection[];
  sourceUrl: string;
}

const tokenSource = TokenSource.endpoint(process.env.NEXT_PUBLIC_LK_TOKEN_ENDPOINT ?? "/api/livekit-token");

/**
 * `useSession` pre-warms a room connection (token fetch + region discovery) in a mount effect,
 * so it must not mount until the visitor opts in -- otherwise every page load silently calls
 * LiveKit Cloud. `LiveVoicePanel` renders only the opt-in button; `ConnectedVoicePanel` is the
 * part that actually touches the SDK, and it mounts for the first time on click.
 */
export function LiveVoicePanel() {
  const [started, setStarted] = useState(false);

  if (!started) {
    return (
      <div className="flex flex-col items-center gap-6 py-10 text-center">
        <div className="relative flex size-32 shrink-0 items-center justify-center rounded-full border border-primary/40 bg-primary/5 shadow-[0_0_70px_rgba(45,212,191,0.2)]">
          <span className="orb-idle absolute inset-5 rounded-full bg-gradient-to-br from-primary/70 to-accent/50 blur-[2px]" />
          <Mic className="relative z-10 size-7 text-foreground/90" />
        </div>
        <p className="max-w-sm text-sm text-muted-foreground">
          Speak naturally — Verix calls the same FDA label lookup live, mid-conversation.
        </p>
        <button
          onClick={() => setStarted(true)}
          className="flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition hover:brightness-110"
        >
          <Mic className="size-4" />
          Start talking to Verix
        </button>
      </div>
    );
  }

  return <ConnectedVoicePanel />;
}

function ConnectedVoicePanel() {
  const session = useSession(tokenSource);
  const agent = useAgent(session);
  const { messages } = useSessionMessages(session);
  const [citations, setCitations] = useState<Citation[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [connecting, setConnecting] = useState(false);
  const autoStarted = useRef(false);
  const [escalatedMessageIds, setEscalatedMessageIds] = useState<Set<string>>(new Set());
  const lastAgentMessageIdRef = useRef<string | null>(null);
  const connectedAtRef = useRef<number | null>(null);
  const [, forceTick] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    if (autoStarted.current) return;
    autoStarted.current = true;
    void start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!session.isConnected) return;
    const room = session.room;
    room.registerTextStreamHandler(CITATIONS_TOPIC, async (reader) => {
      try {
        const text = await reader.readAll();
        const data = JSON.parse(text) as Citation;
        setCitations((prev) => [data, ...prev].slice(0, 6));
        const isRisky = data.sections.some((s) => RISKY_SECTIONS.has(s.section));
        if (isRisky && lastAgentMessageIdRef.current) {
          const id = lastAgentMessageIdRef.current;
          setEscalatedMessageIds((prev) => new Set(prev).add(id));
        }
      } catch {
        // malformed payload -- drop it, the transcript still shows the reply
      }
    });
    return () => room.unregisterTextStreamHandler(CITATIONS_TOPIC);
  }, [session.isConnected, session.room]);

  useEffect(() => {
    const lastAgentMessage = [...messages].reverse().find((m) => m.type !== "userTranscript");
    if (lastAgentMessage) lastAgentMessageIdRef.current = lastAgentMessage.id;
  }, [messages]);

  useEffect(() => {
    if (!session.isConnected) return;
    connectedAtRef.current = Date.now();
    const interval = setInterval(() => forceTick((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, [session.isConnected]);

  async function start() {
    setError(null);
    setCitations([]);
    setConnecting(true);
    try {
      await session.start();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't start the call. Check mic permissions.");
    } finally {
      setConnecting(false);
    }
  }

  async function end() {
    await session.end();
  }

  const isAvailable = agent.isConnected;
  const agentState = isAvailable ? agent.state : session.isConnected ? "connecting" : "disconnected";
  const lastEscalated = escalatedMessageIds.has(lastAgentMessageIdRef.current ?? "");

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      {session.isConnected && <RoomAudioRenderer room={session.room} />}

      <div className="flex flex-col items-center gap-6 py-6 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1.5 font-mono text-[11px] tracking-[0.08em] text-primary uppercase">
            <Mic className="size-3.5" />
            Mic active · WebRTC
          </span>
          <span className="rounded-full border border-chart-2/40 bg-chart-2/10 px-3 py-1.5 font-mono text-[11px] tracking-[0.08em] text-chart-2 uppercase">
            State: {agentState}
          </span>
        </div>

        <AgentOrb state={agentState} microphoneTrack={isAvailable ? agent.microphoneTrack : undefined} reducedMotion={reducedMotion} />

        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {(["listening", "thinking", "speaking", "disconnected"] as const).map((s) => (
            <span
              key={s}
              className={cn(
                "rounded-full border px-3 py-1.5 font-mono text-[11px] tracking-[0.08em] uppercase",
                agentState === s
                  ? "border-primary/50 bg-primary/15 text-primary"
                  : "border-border bg-secondary/40 text-muted-foreground"
              )}
            >
              {s}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 rounded-full border border-border bg-card/80 px-5 py-3 backdrop-blur-xl">
          <button className="flex items-center gap-2 rounded-full border border-border bg-secondary px-4 py-2 text-sm text-foreground transition hover:border-primary/40">
            <Mic className="size-3.5" />
            Mute
          </button>
          <button
            onClick={start}
            className="flex items-center gap-2 rounded-full border border-border bg-secondary px-4 py-2 text-sm text-foreground transition hover:border-primary/40"
          >
            <RefreshCw className="size-3.5" />
            Reconnect
          </button>
          <button className="flex items-center gap-2 rounded-full border border-border bg-secondary px-4 py-2 text-sm text-foreground transition hover:border-primary/40">
            <MessageSquare className="size-3.5" />
            Text mode
          </button>
          <button
            onClick={end}
            className="flex items-center gap-2 rounded-full bg-destructive/90 px-4 py-2 text-sm font-medium text-background transition hover:brightness-110"
          >
            <PhoneOff className="size-3.5" />
            End call
          </button>
        </div>

        {!session.isConnected && (
          <button
            onClick={start}
            disabled={connecting}
            className="flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition hover:brightness-110"
          >
            {connecting ? <Loader2 className="size-4 animate-spin" /> : <Mic className="size-4" />}
            {connecting ? "Connecting…" : "Start talking to Verix"}
          </button>
        )}

        {error && (
          <div className="flex items-start gap-2 rounded-2xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            {error}
          </div>
        )}
      </div>

      <aside className="flex flex-col gap-4 rounded-3xl border border-border bg-card/75 p-6 backdrop-blur-xl lg:col-span-5">
        <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
          <p className="font-heading text-lg font-semibold">Live Transcript</p>
          {session.isConnected && connectedAtRef.current && (
            <span className="font-mono text-xs text-muted-foreground">
              {formatElapsed(Date.now() - connectedAtRef.current)}
            </span>
          )}
        </div>

        {messages.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Your conversation will appear here, turn by turn, as you speak.
          </p>
        )}

        {messages.length > 0 && (
          <div className="flex max-h-72 flex-col gap-3 overflow-y-auto">
            {messages.map((m) => (
              <div
                key={m.id}
                className={cn(
                  "rounded-2xl border p-3.5 text-sm",
                  m.type === "userTranscript" ? "border-border bg-secondary/30" : "border-primary/30 bg-primary/10"
                )}
              >
                <p className="mb-1 font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">
                  {m.type === "userTranscript" ? "You" : "Verix"}
                </p>
                <p className="text-foreground/90">{"message" in m ? m.message : ""}</p>
                {escalatedMessageIds.has(m.id) && (
                  <Badge variant="destructive" className="mt-2 gap-1 text-[10px]">
                    <AlertTriangle className="size-3" />
                    Escalate to clinician
                  </Badge>
                )}
              </div>
            ))}
          </div>
        )}

        {lastEscalated && (
          <div className="flex items-start gap-3 rounded-2xl border border-destructive/40 bg-[rgba(147,0,10,0.3)] p-4">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />
            <div>
              <p className="font-heading font-semibold text-destructive">Emergency & clinician escalation</p>
              <p className="mt-1 text-sm text-foreground/90">
                This turn touched a boxed warning, contraindication, or pregnancy-risk section —
                it needs clinical judgment, not an AI answer.
              </p>
            </div>
          </div>
        )}

        {citations.length > 0 && (
          <div className="flex flex-col gap-2 border-t border-border/40 pt-3">
            <div className="flex items-center justify-between font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">
              <span className="flex items-center gap-1.5">
                <BookOpenText className="size-3.5" />
                Surfaced FDA citations
              </span>
              <span>
                {citations.length} section{citations.length === 1 ? "" : "s"}
              </span>
            </div>
            {citations.map((c, i) => (
              <div key={i} className="rounded-2xl border border-border bg-secondary/30 p-3.5 text-sm">
                <div className="mb-1.5 flex items-center gap-2">
                  <Badge variant="secondary" className="text-[11px]">
                    {c.drugName}
                  </Badge>
                  {!c.found && <span className="text-xs text-muted-foreground">No label found</span>}
                </div>
                {c.sections.slice(0, 2).map((s) => (
                  <p key={s.section} className="text-muted-foreground">
                    <span className="font-medium">{s.label}: </span>
                    <span className="italic">“{s.text.slice(0, 160)}{s.text.length > 160 ? "…" : ""}”</span>
                  </p>
                ))}
              </div>
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}

type VisualAgentState = "disconnected" | "connecting" | "pre-connect-buffering" | "failed" | "initializing" | "idle" | "listening" | "thinking" | "speaking";

interface AgentOrbProps {
  state: VisualAgentState;
  microphoneTrack: TrackReference | undefined;
  reducedMotion: boolean;
}

function AgentOrb({ state, microphoneTrack, reducedMotion }: AgentOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const attachedTrackRef = useRef<MediaStreamTrack | null>(null);

  const ensureAnalyser = useCallback((mediaStreamTrack: MediaStreamTrack) => {
    if (!audioCtxRef.current) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new Ctx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === "suspended") void ctx.resume();

    sourceRef.current?.disconnect();
    analyserRef.current?.disconnect();

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.75;
    const stream = new MediaStream([mediaStreamTrack]);
    const source = ctx.createMediaStreamSource(stream);
    source.connect(analyser);
    sourceRef.current = source;
    analyserRef.current = analyser;
  }, []);

  useEffect(() => {
    const mediaStreamTrack = microphoneTrack?.publication?.track?.mediaStreamTrack;
    if (mediaStreamTrack && mediaStreamTrack !== attachedTrackRef.current) {
      attachedTrackRef.current = mediaStreamTrack;
      ensureAnalyser(mediaStreamTrack);
    }
    if (!mediaStreamTrack) {
      attachedTrackRef.current = null;
      sourceRef.current?.disconnect();
      analyserRef.current?.disconnect();
      sourceRef.current = null;
      analyserRef.current = null;
    }
  }, [microphoneTrack, ensureAnalyser]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      sourceRef.current?.disconnect();
      analyserRef.current?.disconnect();
      // React's dev-mode Strict Mode double-invokes this cleanup once synthetically right after
      // mount, then again on the real unmount -- both runs see the same audioCtxRef, so an
      // unconditional close() throws "Cannot close a closed AudioContext" the second time.
      // Guard on state and null the ref so a repeat call is a no-op.
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        void audioCtxRef.current.close();
      }
      audioCtxRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (state !== "speaking" || reducedMotion || !analyserRef.current || !canvasRef.current) return;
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
    const bars = 48;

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
        const inner = size * 0.3;
        const len = size * 0.16 * v + size * 0.01;
        const x1 = cx + Math.cos(angle) * inner;
        const y1 = cy + Math.sin(angle) * inner;
        const x2 = cx + Math.cos(angle) * (inner + len);
        const y2 = cy + Math.sin(angle) * (inner + len);
        context2d!.strokeStyle = i % 2 === 0 ? "#2dd4bf" : "#8b5cf6";
        context2d!.lineWidth = 2.5;
        context2d!.lineCap = "round";
        context2d!.beginPath();
        context2d!.moveTo(x1, y1);
        context2d!.lineTo(x2, y2);
        context2d!.stroke();
      }

      const avg = sum / bars;
      const coreR = size * (0.22 + avg * 0.1);
      const grad = context2d!.createRadialGradient(cx, cy, 0, cx, cy, coreR);
      grad.addColorStop(0, "rgba(45,212,191,0.9)");
      grad.addColorStop(1, "rgba(139,92,246,0.3)");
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
  }, [state, reducedMotion]);

  return (
    <div
      className={cn(
        "relative flex size-64 shrink-0 items-center justify-center overflow-hidden rounded-full border",
        state === "failed"
          ? "border-destructive/40 bg-destructive/10"
          : "border-primary/40 bg-primary/5 shadow-[0_0_70px_rgba(45,212,191,0.28),0_0_130px_rgba(139,92,246,0.2)]"
      )}
    >
      {(state === "disconnected" || state === "idle") && (
        <span className="orb-idle absolute inset-10 rounded-full bg-gradient-to-br from-primary/70 to-accent/50 blur-[2px]" />
      )}
      {(state === "connecting" || state === "pre-connect-buffering" || state === "initializing" || state === "listening" || state === "thinking") && (
        <>
          <span className="orb-think-ring absolute inset-6 rounded-full border-2 border-dashed border-primary/60" />
          <span className="orb-glow-pulse absolute inset-12 rounded-full bg-gradient-to-br from-primary/60 to-accent/40" />
        </>
      )}
      {state === "speaking" && reducedMotion && (
        <span className="orb-glow-pulse absolute inset-10 rounded-full bg-gradient-to-br from-primary to-accent/70" />
      )}
      {state === "speaking" && !reducedMotion && <canvas ref={canvasRef} className="absolute inset-0 size-full" />}
      {state === "failed" && <span className="absolute inset-10 rounded-full bg-destructive/20" />}
      <Mic className="relative z-10 size-7 text-foreground/90" />
    </div>
  );
}
