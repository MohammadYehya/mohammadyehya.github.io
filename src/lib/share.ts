import type { Metadata } from "next";

export const site = "https://mohammadyehya.github.io";

// What search results and shared links say under my name, for Home. Every other page says what's on it
export const description =
  "AI / Machine Learning Engineer in Dublin, doing an MSc in Advanced Artificial Intelligence at University College Dublin. My projects, work and resume.";

// The picture every shared link shows (public/opengraph-image.png)
const picture = {
  url: "/opengraph-image.png",
  width: 1200,
  height: 630,
  alt: "Mohammad Yehya, AI / Machine Learning Engineer",
};

export const about = {
  Skills:
    "The languages, frameworks and tools I work with, from Python, PyTorch and LangGraph to React, Docker and Azure. Open one to see where I've used it.",
  Projects:
    "What I've built: multi-agent AI tools, computer vision systems, research, web apps, games and a Linux distribution.",
  Experience:
    "My work as an AI and machine learning engineer at Systems Limited, Imperium Dynamics, Toyota Indus Motor Company, EyeconAI and Syslab.ai, and what I built at each.",
  Education:
    "My MSc in Advanced Artificial Intelligence at University College Dublin, my BS in Computer Science from FAST NUCES, and my Microsoft and GitHub certifications.",
  Resume: "My CV, to read on the page or download as a PDF.",
  Contact: "How to reach me: email, phone, LinkedIn or GitHub. I'm based in Dublin, Ireland.",
};

// How a page shows up in search results and when someone shares a link to it: its own address, title and
// description, and the picture
export function shareAs(path: string, page?: keyof typeof about): Metadata {
  const title = page ? `Mohammad Yehya | ${page}` : "Mohammad Yehya";
  const said = page ? about[page] : description;
  return {
    description: said,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: "Mohammad Yehya",
      title,
      description: said,
      url: path,
      images: [picture],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: said,
      images: [picture],
    },
  };
}
