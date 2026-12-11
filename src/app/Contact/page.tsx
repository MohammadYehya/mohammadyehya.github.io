import Frame from "@/components/myui/Frame";
import { Loaded } from "@/components/myui/SiteData";
import ContactRows, { LocalTime } from "@/components/myui/ContactRows";
import ContactMark from "@/components/myui/ContactMark";
import { Metadata } from "next";
import { shareAs } from "@/lib/share";

export const metadata: Metadata = {
  title: "Contact",
  ...shareAs("/Contact", "Contact"),
};

export default function Contact() {
  return (
    <Frame here="/Contact">
      <Loaded title="Get in touch">
      <main className="animate-fadein">
        <div className="page-col">
          <h1 className="page-title">Get in touch</h1>
          <div className="mt-6">
            <LocalTime />
          </div>
          {/* The card, with the mark beside it centred on it. On a phone the
              mark signs off under the card, on the same left edge */}
          <div className="mt-8 flex flex-col lg:flex-row lg:items-center gap-x-10">
            <section className="w-full lg:w-[55%] lg:max-w-[620px] border rounded-xl p-4 md:p-5">
              <ContactRows />
            </section>
            <section className="flex flex-1 justify-start lg:justify-center items-center">
              <ContactMark />
            </section>
          </div>
        </div>
      </main>
      </Loaded>
    </Frame>
  );
}
