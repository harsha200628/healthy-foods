import type { Metadata, Viewport } from "next";
import "@fontsource-variable/lora";
import "@fontsource-variable/plus-jakarta-sans";
import { OwnerAuthProvider } from "@/components/providers/OwnerAuthProvider";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f7f8f5",
};

export const metadata: Metadata = {
  title: "House Of Bowls — Owner Kitchen Portal",
  description:
    "Private owner kitchen console for House Of Bowls (HOB) to manage menu items, upload photos, inspect delivery locations, and accept or manage orders and subscriptions.",
  appleWebApp: {
    capable: true,
    title: "HOB Kitchen",
    statusBarStyle: "default",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <OwnerAuthProvider>{children}</OwnerAuthProvider>
      </body>
    </html>
  );
}
