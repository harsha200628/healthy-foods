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
  title: "Nutri Bowl | The Complete Bowl",
  description:
    "Nutri Bowl — The Complete Bowl. Fresh small-batch salads crafted daily. Create an account with your mobile number and password, save your delivery addresses, and order online.",
  appleWebApp: {
    capable: true,
    title: "Nutri Bowl",
    statusBarStyle: "default",
  },
  openGraph: {
    title: "Nutri Bowl — The Complete Bowl",
    description:
      "Crisp, wholesome salad bowls prepared fresh each morning for campus and local delivery.",
    type: "website",
    locale: "en_US",
    siteName: "Nutri Bowl",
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
