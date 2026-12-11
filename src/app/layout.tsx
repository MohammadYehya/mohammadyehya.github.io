import type { Metadata } from "next";
import { Inter_Tight, JetBrains_Mono } from "next/font/google";

import { SiteDataProvider } from "@/components/myui/SiteData";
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
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <SiteDataProvider>{children}</SiteDataProvider>
      </body>
    </html>
  );
}
