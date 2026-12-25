import type { Metadata, Viewport } from "next";
import "./globals.css";
import NHSHeader from "./components/NHSHeader";
import NHSFooter from "./components/NHSFooter";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#005eb8",
};

export const metadata: Metadata = {
  title: "NHS Shift Countdown",
  description:
    "Calculate how many NHS shifts you have left until retirement",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
  openGraph: {
    title: "NHS Shift Countdown",
    description:
      "Find out exactly how many NHS shifts you have remaining until retirement.",
    siteName: "NHS Shift Countdown",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "NHS Shift Countdown",
    description:
      "Find out exactly how many NHS shifts you have remaining until retirement.",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "NHS Shifts",
  },
  formatDetection: {
    telephone: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-dvh flex flex-col">
        <NHSHeader />
        <main className="flex-1" id="maincontent">
          {children}
        </main>
        <NHSFooter />
      </body>
    </html>
  );
}
