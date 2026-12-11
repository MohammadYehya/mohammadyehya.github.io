import type { Metadata } from "next";

// What search results and shared links say under my name
export const description =
  "AI / Machine Learning Engineer in Dublin, doing an MSc in Advanced Artificial Intelligence at University College Dublin. My projects, work and resume.";

// The picture every shared link shows (public/opengraph-image.png)
const picture = {
  url: "/opengraph-image.png",
  width: 1200,
  height: 630,
  alt: "Mohammad Yehya, AI / Machine Learning Engineer",
};

// How a page shows up when someone shares a link to it: its own address and title, my description, and the picture
export function shareAs(path: string, page?: string): Metadata {
  const title = page ? `Mohammad Yehya | ${page}` : "Mohammad Yehya";
  return {
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: "Mohammad Yehya",
      title,
      description,
      url: path,
      images: [picture],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [picture],
    },
  };
}
