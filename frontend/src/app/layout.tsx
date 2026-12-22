import type { Metadata } from "next";
import { Anek_Devanagari, Anek_Latin } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";

// Two scripts drawn as one family, so Hindi and English messages sit together.
const latin = Anek_Latin({ subsets: ["latin"], variable: "--font-latin" });
const devanagari = Anek_Devanagari({ subsets: ["devanagari"], variable: "--font-devanagari", preload: false });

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
    <html lang="en" className={`${latin.variable} ${devanagari.variable}`}>
      <body><AppProvider>{children}</AppProvider></body>
    </html>
  );
}
