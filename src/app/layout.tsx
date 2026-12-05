import type { Metadata } from "next";
import { Wix_Madefor_Display, Instrument_Sans, Red_Hat_Mono } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const wixMadeforDisplay = Wix_Madefor_Display({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const instrumentSans = Instrument_Sans({
  variable: "--font-body",
  subsets: ["latin"],
});

const redHatMono = Red_Hat_Mono({
  variable: "--font-data",
  subsets: ["latin"],
  weight: ["500", "600"],
});

export const metadata: Metadata = {
  title: "Verix — Ask. Talk. Verify.",
  description:
    "A voice and text AI agent for FDA-approved drug information — with real label citations, live conversation, and clear clinical handoffs.",
};

// Reads the visitor's last choice before paint so the first frame renders in the right
// theme instead of flashing dark→light (there's no next-themes dependency in this project,
// so the toggle in `theme-toggle.tsx` manages the `dark` class + localStorage directly).
const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("verix-theme");if(t==="light"){document.documentElement.classList.remove("dark");}}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`dark ${wixMadeforDisplay.variable} ${instrumentSans.variable} ${redHatMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
