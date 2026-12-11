import Frame from "@/components/myui/Frame";
import { HomeFromData } from "@/components/myui/HomeGrain";
import { Loaded } from "@/components/myui/SiteData";

export default function Home() {
  return (
    <Frame here="/" scroll={false}>
      <Loaded>
        <HomeFromData />
      </Loaded>
    </Frame>
  );
}
