import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/inter";
import { OwnerAuthProvider } from "@/components/providers/OwnerAuthProvider";
import { OwnerThemeProvider } from "@/components/providers/OwnerThemeProvider";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#07120c",
};

export const metadata: Metadata = {
  title: "House Of Bowls — Owner Kitchen Portal",
  description:
    "Private owner kitchen console for House Of Bowls (HOB) to manage menu items, upload photos, inspect delivery locations, and accept or manage orders and subscriptions.",
  appleWebApp: {
    capable: true,
    title: "HOB Kitchen",
    statusBarStyle: "black-translucent",
  },
  robots: {
    index: false,
    follow: false,
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('hob_owner_theme_v1');if(t==='light'){document.documentElement.classList.remove('dark')}else{document.documentElement.classList.add('dark')}}catch(e){document.documentElement.classList.add('dark')}})();`;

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
        <OwnerThemeProvider>
          <OwnerAuthProvider>{children}</OwnerAuthProvider>
        </OwnerThemeProvider>
      </body>
    </html>
  );
}
