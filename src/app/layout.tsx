import type { Metadata, Viewport } from "next";
import { Background } from "@/components/Background";
import "./globals.css";

export const metadata: Metadata = {
  title: "MB Quiz",
  description: "Live trivia for the whole room. Host on the big screen, play from your phone.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#a9d8ff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Background />
        {children}
      </body>
    </html>
  );
}
