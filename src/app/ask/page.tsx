import { Suspense } from "react";
import { Nav } from "@/components/landing/nav";
import { Footer } from "@/components/landing/footer";
import { AgentDemo } from "@/components/landing/agent-demo";

export const metadata = {
  title: "Ask Verix — Text Agent Workspace",
};

export default function AskPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-glow-field">
      <Nav />
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6">
        <Suspense fallback={null}>
          <AgentDemo />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
