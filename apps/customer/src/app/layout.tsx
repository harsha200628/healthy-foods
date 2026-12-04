import type { Metadata, Viewport } from "next";
import "@fontsource-variable/lora";
import "@fontsource-variable/plus-jakarta-sans";
import { AuthProvider } from "@/components/providers/AuthProvider";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#faf9f5",
};

export const metadata: Metadata = {
  title: "House Of Bowls | Fresh Daily Bowls",
  description:
    "House Of Bowls (HOB). Fresh small-batch bowls crafted daily with morning delivery from 7:00 AM – 9:00 AM.",
  appleWebApp: {
    capable: true,
    title: "House Of Bowls",
    statusBarStyle: "default",
  },
  openGraph: {
    title: "House Of Bowls",
    description:
      "Crisp, wholesome bowls prepared fresh each morning for 7:00 AM – 9:00 AM delivery.",
    type: "website",
    locale: "en_IN",
    siteName: "House Of Bowls",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased selection:bg-[var(--bg-accent-soft)] selection:text-[var(--text-primary)]">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
