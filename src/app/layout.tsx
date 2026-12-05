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
  title: "Verix — Grounded drug-information agent",
  description:
    "A multi-tool AI agent that answers drug-information questions grounded in real FDA label data, with inline citations and an audit trail.",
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
