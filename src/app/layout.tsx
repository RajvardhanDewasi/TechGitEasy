import type { Metadata, Viewport } from "next";
import { appConfig } from "@/config/app";
import "./globals.css";

export const metadata: Metadata = { title: appConfig.name, description: appConfig.description };
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "dark light",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
