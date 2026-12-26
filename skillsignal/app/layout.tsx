import type { Metadata } from "next";
import { Inter } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const sans = Inter({ subsets: ["latin"], variable: "--sans" });
const serif = localFont({
  src: [
    { path: "./fonts/DejaVuSerif.ttf", style: "normal", weight: "400" },
    { path: "./fonts/DejaVuSerif-Italic.ttf", style: "italic", weight: "400" },
  ],
  variable: "--serif",
});

export const metadata: Metadata = { title: "SkillSignal", description: "Internships that match your interests" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
