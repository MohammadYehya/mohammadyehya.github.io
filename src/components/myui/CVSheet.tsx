export function Sheet({ children }: { children?: React.ReactNode }) {
  return (
    <div className="w-full bg-white shadow-2xl ring-1 ring-black/5 rounded-sm overflow-hidden">
      {children}
    </div>
  );
}

export function SheetPlaceholder() {
  return (
    <Sheet>
      <div className="w-full aspect-[210/297] animate-pulse bg-neutral-100" />
    </Sheet>
  );
}
