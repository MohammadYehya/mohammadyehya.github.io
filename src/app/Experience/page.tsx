import Navbar from "@/components/myui/Navbar";
import ExperienceBoard from "@/components/myui/ExperienceBoard";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Experience",
};

export default function Experience() {
  return (
    <div className="h-screen">
      <Navbar />
      <ScrollArea className="h-[calc(100%-45px)] animate-fadein">
        <main className="w-full flex justify-center">
          <div className="my-10 w-full max-w-[1080px] px-4">
            <h1 className="lg:text-7xl text-5xl font-bold text-center mb-8">
              Experience
            </h1>
            <ExperienceBoard />
          </div>
        </main>
      </ScrollArea>
    </div>
  );
}
