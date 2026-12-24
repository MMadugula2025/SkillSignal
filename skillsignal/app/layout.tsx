import type { Metadata } from "next";
import { Inter, Newsreader } from "next/font/google";
import "./globals.css";

const sans = Inter({ subsets: ["latin"], variable: "--sans" });
const serif = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], variable: "--serif" });

export const metadata: Metadata = { title: "SkillSignal", description: "Internships that match your interests" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
