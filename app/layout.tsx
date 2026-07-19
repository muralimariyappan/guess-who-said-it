import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Guess Who Said It",
  description:
    "A browser party game for office teams. Answer anonymously, then guess who said what.",
};

export const viewport: Viewport = {
  themeColor: "#fff6ec",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: browser extensions (translators, form fillers,
    // dark-mode tools) inject attributes into <html>/<body> before React
    // hydrates. That is harmless and outside our control, so we don't warn on it.
    <html
      lang="en"
      className={`${fredoka.variable} ${nunito.variable} antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-dvh" suppressHydrationWarning>
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
