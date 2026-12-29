import { TourHost } from "@/features/tour/entry";
import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { ThemeProvider } from "next-themes";
import { appConfig } from "@/config/app";
import "./globals.css";
import { AccountProvider } from "@/features/account";
export const metadata: Metadata = { title: appConfig.name, description: appConfig.description };
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "dark light",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable}`}
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider
          attribute="data-theme"
          defaultTheme="dark"
          storageKey="techgiteasy-theme"
          enableSystem
        >
          <AccountProvider>
            {children}
            <TourHost />
          </AccountProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
