import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/inter";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { PwaProvider } from "@/components/providers/PwaProvider";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import "./globals.css";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#07120c",
};

export const metadata: Metadata = {
  title: "House Of Bowls | Fresh Daily Bowls",
  description:
    "House Of Bowls (HOB). Next-gen high-protein bowls crafted fresh daily with Morning (7–11 AM) and Evening (5–11 PM) delivery — delivered within 30 minutes of your selected time.",
  manifest: `${BASE_PATH}/manifest.webmanifest`,
  icons: {
    icon: [
      { url: `${BASE_PATH}/icons/icon-192.png`, sizes: "192x192", type: "image/png" },
      { url: `${BASE_PATH}/icons/icon-512.png`, sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: `${BASE_PATH}/icons/apple-touch-icon.png`, sizes: "180x180" }],
  },
  appleWebApp: {
    capable: true,
    title: "House Of Bowls",
    statusBarStyle: "black-translucent",
  },
  openGraph: {
    title: "House Of Bowls",
    description:
      "Fresh, macro-balanced bowls delivered within 30 minutes of your Morning (7–11 AM) or Evening (5–11 PM) slot.",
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
const PWA_CAPTURE_SCRIPT = `(function(){try{window.__hobInstallPrompt=null;window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__hobInstallPrompt=e;window.dispatchEvent(new Event('hob:installready'));});if('serviceWorker' in navigator){navigator.serviceWorker.register('${BASE_PATH}/sw.js').catch(function(){});}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: PWA_CAPTURE_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased selection:bg-[var(--accent-primary)] selection:text-[var(--accent-ink)]">
        <ThemeProvider>
          <PwaProvider>
            <AuthProvider>{children}</AuthProvider>
          </PwaProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
