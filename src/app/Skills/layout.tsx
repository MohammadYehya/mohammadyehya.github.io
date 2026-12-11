import type { Metadata } from "next";
import type { ReactNode } from "react";
import { shareAs } from "@/lib/share";

// The Skills page draws itself in the browser, so its title is set here
export const metadata: Metadata = {
  title: "Skills",
  ...shareAs("/Skills", "Skills"),
};

export default function SkillsLayout({ children }: { children: ReactNode }) {
  return children;
}
