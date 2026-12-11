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
      <main>
        <div className="page-col flex flex-col lg:block">
          <h1 className="page-title">Get in touch</h1>
          <div className="mt-6">
            <LocalTime />
          </div>
          {/* The card, with the mark beside it centred on it. On a phone the
              mark heads the page instead, above the title on the same left
              edge, where it's seen rather than left under the card */}
          <div className="contents lg:flex lg:mt-8 lg:flex-row lg:items-center gap-x-10">
            <section className="mt-8 lg:mt-0 w-full lg:w-[55%] lg:max-w-[620px] border rounded-xl p-4 md:p-5">
              <ContactRows />
            </section>
            <section className="order-first lg:order-none mb-5 lg:mb-0 flex flex-1 justify-start lg:justify-center items-center">
              <ContactMark />
            </section>
          </div>
        </div>
      </main>
      </Loaded>
    </Frame>
  );
}
