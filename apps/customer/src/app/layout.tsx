import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/inter";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#07120c",
};

export const metadata: Metadata = {
  title: "House Of Bowls | Fresh Daily Bowls",
  description:
    "House Of Bowls (HOB). Next-gen high-protein bowls crafted fresh daily with Morning (7–11 AM) and Evening (5–11 PM) delivery, plus 6-day weekly & 24-day monthly meal packs.",
  appleWebApp: {
    capable: true,
    title: "House Of Bowls",
    statusBarStyle: "black-translucent",
  },
  openGraph: {
    title: "House Of Bowls",
    description:
      "Fresh, macro-balanced bowls with Morning (7–11 AM) or Evening (5–11 PM) delivery.",
    type: "website",
    locale: "en_IN",
    siteName: "House Of Bowls",
  },
  robots: {
    index: true,
    follow: true,
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('hob_theme_v1');if(t==='light'){document.documentElement.classList.remove('dark')}else{document.documentElement.classList.add('dark')}}catch(e){document.documentElement.classList.add('dark')}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased selection:bg-[var(--accent-primary)] selection:text-[var(--accent-ink)]">
        <ThemeProvider>
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
