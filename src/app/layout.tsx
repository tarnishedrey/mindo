import type { Metadata, Viewport } from "next";
import { AuthProvider } from "@/components/AuthProvider";
import { HelloSplash, helloScript } from "@/components/Hello";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mindo: Mind and Do",
  description: "Temukan teman belajar yang cara belajarnya cocok denganmu.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fff8f3",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <link rel="preload" href="/fonts/inter-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <script dangerouslySetInnerHTML={{ __html: helloScript }} />
      </head>
      <body className="antialiased">
        <AuthProvider>
          {children}
          <HelloSplash />
        </AuthProvider>
      </body>
    </html>
  );
}
