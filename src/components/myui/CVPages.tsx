"use client";

import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import type { PDFDocumentProxy } from "pdfjs-dist";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { Sheet, SheetPlaceholder } from "./CVSheet";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

export default function CVPages({
  file,
  onReady,
}: {
  file: string;
  // Hands the loaded PDF up, so the viewer can read its bookmarks and date
  onReady?: (pdf: PDFDocumentProxy) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [pages, setPages] = useState(0);

  useEffect(() => {
    if (!box.current) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.floor(entry.contentRect.width))
    );
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={box} className="w-full">
      <Document
        file={file}
        onLoadSuccess={(pdf) => {
          setPages(pdf.numPages);
          onReady?.(pdf);
        }}
        loading={<SheetPlaceholder />}
        error={
          <p className="text-center text-slate-500 py-20">
            The CV couldn&apos;t be shown here.{" "}
            <a href={file} className="underline" target="_blank" rel="noreferrer">
              Open the PDF instead
            </a>
            .
          </p>
        }
        className="flex flex-col gap-8"
      >
        {width > 0 &&
          Array.from({ length: pages }, (_, i) => (
            <div key={i} data-cv-page={i + 1}>
              <Sheet>
                <Page
                  pageNumber={i + 1}
                  width={width}
                  loading={<div className="w-full aspect-[210/297]" />}
                />
              </Sheet>
            </div>
          ))}
      </Document>
    </div>
  );
}
