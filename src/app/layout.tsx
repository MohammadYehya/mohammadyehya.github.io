import type { Metadata } from "next";
import { Inter_Tight, JetBrains_Mono } from "next/font/google";

import { SiteDataProvider } from "@/components/myui/SiteData";
import Sweep from "@/components/myui/Sweep";
import Opening from "@/components/myui/Opening";
import { description, shareAs } from "@/lib/share";
import "./globals.css";

const sans = Inter_Tight({ subsets: ["latin"], variable: "--font-inter-tight" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono" });

export const metadata: Metadata = {
  metadataBase: new URL("https://mohammadyehya.github.io"),
  title: {
    default: "Mohammad Yehya",
    template: "Mohammad Yehya | %s"
  },
  description,
  ...shareAs("/"),
  verification:{
    google: "jEKV7jviXcZq2g0MhNMmwvo9Oj8ip4LYyjOuvDfL6pY"
  }  
};
// Hides the page under bare paper before it first paints, for the opening (Opening.tsx) to part, unless motion's
// turned down. If the site's code never gets to run the opening, the page shows anyway after a few seconds
const opening = `(function(){try{if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;var d=document.documentElement;d.dataset.opening="";d.dataset.cover="";setTimeout(function(){if(d.dataset.opening===""){delete d.dataset.opening;delete d.dataset.cover;}},8000);}catch(e){}})()`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: opening }} />
      </head>
      <body>
        <SiteDataProvider>{children}</SiteDataProvider>
        <Sweep />
        <Opening />
      </body>
    </html>
  );
}
