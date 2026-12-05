import { Nav } from "@/components/landing/nav";
import { Hero } from "@/components/landing/hero";
import { QuickAsk } from "@/components/landing/quick-ask";
import { CoreCapabilities } from "@/components/landing/core-capabilities";
import { Footer } from "@/components/landing/footer";

export default function Home() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <Nav />
      <main className="flex-1 pb-12">
        <Hero />
        <QuickAsk />
        <CoreCapabilities />
      </main>
      <Footer />
    </div>
  );
}
