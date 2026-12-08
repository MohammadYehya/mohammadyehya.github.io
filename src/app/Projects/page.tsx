import Navbar from "@/components/myui/Navbar";
import { Suspense } from "react";
import ProjectGrid, { ProjectBoard } from "@/components/myui/ProjectGrid";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Projects",
};

export default function Projects() {
  return (
    <div className="h-screen">
      <Navbar />
      <ScrollArea className="h-[calc(100%-45px)] animate-fadein">
        <main className="my-10 w-full flex justify-center">
          <div className="flex px-4 w-full md:w-[80%] justify-center flex-col">
            <h1 className="text-7xl font-bold flex justify-center mb-8">
              Projects
            </h1>
            <Suspense fallback={<ProjectBoard />}>
              <ProjectGrid />
            </Suspense>
          </div>
        </main>
      </ScrollArea>
    </div>
  );
}
