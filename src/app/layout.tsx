import type { Metadata } from "next";
import { Comic_Neue } from "next/font/google";
import AuthGate from "@/components/AuthGate";
import "./globals.css";

const comicNeue = Comic_Neue({
  variable: "--font-comic-neue",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "Bracket Builder",
  description: "Byg og administrer turneringsbrackets med single eller double elimination.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="da" className={`${comicNeue.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-white font-sans text-slate-900">
        <AuthGate>{children}</AuthGate>
      </body>
    </html>
  );
}
