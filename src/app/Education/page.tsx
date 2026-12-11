import Certifications from "@/components/myui/Certifications";
import Frame from "@/components/myui/Frame";
import { Loaded } from "@/components/myui/SiteData";
import Schools from "@/components/myui/Schools";
import { Metadata } from "next";
import { shareAs } from "@/lib/share";

export const metadata: Metadata = {
  title: "Education",
  ...shareAs("/Education", "Education"),
};

export default function Education() {
  return (
    <Frame here="/Education">
      <Loaded title="Education">
        <main className="animate-fadein">
          <div className="page-col">
            <h1 className="page-title mb-8">Education</h1>
            <Schools />
            <Certifications />
          </div>
        </main>
      </Loaded>
    </Frame>
  );
}
