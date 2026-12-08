"use client";

import dynamic from "next/dynamic";
import { Download, ExternalLink } from "lucide-react";
import { SheetPlaceholder } from "./CVSheet";

const CVPages = dynamic(() => import("./CVPages"), {
  ssr: false,
  loading: () => <SheetPlaceholder />,
});

const button =
  "flex items-center gap-2 px-3 py-1.5 text-sm rounded-lg border border-neutral-300 bg-white hover:bg-slate-100 transition-colors duration-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black";

export default function CVViewer({ file }: { file: string }) {
  return (
    <div className="w-full max-w-[850px] px-4 flex flex-col gap-4">
      <div className="flex justify-end gap-2">
        <a href={file} download="Mohammad Yehya CV.pdf" className={button}>
          <Download className="w-4 h-4" />
          Download
        </a>
        <a href={file} target="_blank" rel="noreferrer" className={button}>
          <ExternalLink className="w-4 h-4" />
          Open PDF
        </a>
      </div>
      <CVPages file={file} />
    </div>
  );
}
