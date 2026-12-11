import Frame from "@/components/myui/Frame";
import { Loaded } from "@/components/myui/SiteData";
import { Metadata } from "next";
import { shareAs } from "@/lib/share";
import { CVFromData } from "@/components/myui/CVViewer";

export const metadata: Metadata = {
  title: "Resume",
  ...shareAs("/Resume", "Resume"),
};

export default function Resume() {
  return (
    <Frame here="/Resume">
      <Loaded title="Resume">
        <main className="animate-fadein">
          <div className="page-col">
            <h1 className="page-title mb-8">Resume</h1>
            <CVFromData />
          </div>
        </main>
      </Loaded>
    </Frame>
  );
}
