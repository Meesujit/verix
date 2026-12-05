import { Nav } from "@/components/landing/nav";
import { Footer } from "@/components/landing/footer";
import { LabelExplorerWorkspace } from "@/components/landing/label-explorer-workspace";

export const metadata = {
  title: "Verix — Label Explorer & Safety States",
};

export default function LabelExplorerPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-glow-field">
      <Nav />
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6">
        <LabelExplorerWorkspace />
      </main>
      <Footer />
    </div>
  );
}
