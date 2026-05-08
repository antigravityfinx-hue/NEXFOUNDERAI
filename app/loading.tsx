export default function GlobalLoading(): React.JSX.Element {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="relative h-12 w-12">
          <span className="absolute inset-0 animate-ping rounded-full bg-primary/30" />
          <span className="absolute inset-2 animate-pulse rounded-full bg-primary/60" />
        </div>
        <p className="text-sm tracking-widest text-white/30 uppercase">Loading</p>
      </div>
    </div>
  );
}
