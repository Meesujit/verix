import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { Nav } from "@/components/landing/nav";
import { Footer } from "@/components/landing/footer";
import { LiveVoicePanel } from "@/components/landing/live-voice-panel";

export const metadata = {
  title: "Talk to Verix — Live Voice Workspace",
};

export default function TalkPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-glow-field">
      <Nav />
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6">
        <Suspense
          fallback={
            <div className="flex items-center justify-center py-24">
              <Loader2 className="size-6 animate-spin text-primary" />
            </div>
          }
        >
          <LiveVoicePanel />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
