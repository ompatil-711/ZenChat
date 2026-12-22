import type { Metadata } from "next";
import { Noto_Sans_Devanagari, Public_Sans } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import { themeScript } from "@/lib/theme-script";

const latin = Public_Sans({ subsets: ["latin"], variable: "--font-latin" });
const devanagari = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--font-devanagari", preload: false });

export const metadata: Metadata = {
  title: "ZenChat",
  description: "Chat one to one with people who accept your request.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${latin.variable} ${devanagari.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body><AppProvider>{children}</AppProvider></body>
    </html>
  );
}
