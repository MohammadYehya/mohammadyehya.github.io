import Image from "next/image";

// A job's logo in a small white box. A wordmark gets a wider box, so it's
// big enough to read without being cut. The open card's is bigger: 60px on
// a phone, 76px on a wider screen
const boxes = {
  40: {
    square: "w-10 h-10",
    wide: "w-[72px] h-10",
    box: "p-1.5 rounded-[10px]",
  },
  76: {
    square: "w-[60px] h-[60px] md:w-[76px] md:h-[76px]",
    wide: "w-[104px] h-[60px] md:w-[132px] md:h-[76px]",
    box: "job-logo-in p-2 md:p-2.5 rounded-[14px] md:rounded-2xl shadow-[0_6px_18px_rgba(0,0,0,0.06)]",
  },
};

export default function JobLogo({
  src,
  wide = false,
  size,
}: {
  src: string;
  wide?: boolean;
  size: 40 | 76;
}) {
  return (
    <span
      data-job-logo
      className={`flex shrink-0 items-center justify-center border border-neutral-200 bg-white ${boxes[size].box} ${boxes[size][wide ? "wide" : "square"]}`}
    >
      <Image
        src={src}
        alt=""
        width={wide ? size * 2 : size}
        height={size}
        className="w-full h-full object-contain"
        draggable={false}
      />
    </span>
  );
}
