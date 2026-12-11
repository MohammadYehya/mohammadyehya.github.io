import Frame from "@/components/myui/Frame";
import { Loaded } from "@/components/myui/SiteData";
import ExperienceBoard from "@/components/myui/ExperienceBoard";
import { Metadata } from "next";
import { shareAs } from "@/lib/share";

export const metadata: Metadata = {
  title: "Experience",
  ...shareAs("/Experience", "Experience"),
};

export default function Experience() {
  return (
    <Frame here="/Experience">
      <Loaded title="Experience">
        <main className="animate-fadein">
          <div className="page-col">
            <h1 className="page-title mb-8">Experience</h1>
            <ExperienceBoard />
          </div>
        </main>
      </Loaded>
    </Frame>
  );
}
