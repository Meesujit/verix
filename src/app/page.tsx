import { Suspense } from "react";
import { Nav } from "@/components/landing/nav";
import { Hero } from "@/components/landing/hero";
import { Architecture } from "@/components/landing/architecture";
import { AgentDemo } from "@/components/landing/agent-demo";
import { LiveVoicePanel } from "@/components/landing/live-voice-panel";
import { Card, CardContent } from "@/components/ui/card";
import { Stack } from "@/components/landing/stack";
import { Footer } from "@/components/landing/footer";
import { Radio, Loader2 } from "lucide-react";

export default function Home() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <Nav />
      <main className="flex-1">
        <Hero />
        <Architecture />
        <section className="mx-auto max-w-6xl px-6 py-24">
          <AgentDemo />
        </section>
        <section className="mx-auto max-w-6xl px-6 py-24">
          <div className="mb-6 flex items-center gap-2 text-sm text-muted-foreground">
            <Radio className="size-4 text-primary" />
            Or talk to it — a live WebRTC voice session over LiveKit, grounded the same way.
          </div>
          <Card className="border-border/60 bg-card/60 backdrop-blur">
            <CardContent className="p-6">
              <Suspense fallback={<Loader2 className="size-5 animate-spin text-primary" />}>
                <LiveVoicePanel />
              </Suspense>
            </CardContent>
          </Card>
        </section>
        <Stack />
      </main>
      <Footer />
    </div>
  );
}
