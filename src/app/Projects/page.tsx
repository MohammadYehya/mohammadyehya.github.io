import Frame from "@/components/myui/Frame";
import { Loaded } from "@/components/myui/SiteData";
import { Suspense } from "react";
import ProjectGrid, { ProjectBoard } from "@/components/myui/ProjectGrid";
import { Metadata } from "next";
import { shareAs } from "@/lib/share";

export const metadata: Metadata = {
  title: "Projects",
  ...shareAs("/Projects", "Projects"),
};

export default function Projects() {
  return (
    <Frame here="/Projects">
      <Loaded title="Projects">
        <main className="animate-fadein">
          <div className="page-col">
            <h1 className="page-title mb-8">Projects</h1>
            <Suspense fallback={<ProjectBoard />}>
              <ProjectGrid />
            </Suspense>
          </div>
        </main>
      </Loaded>
    </Frame>
  );
}
