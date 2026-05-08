export default function DashboardLoading(): React.JSX.Element {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="relative h-10 w-10">
          <span className="absolute inset-0 animate-ping rounded-full bg-primary/30" />
          <span className="absolute inset-2 animate-pulse rounded-full bg-primary/60" />
        </div>
        <p className="text-xs tracking-widest text-white/30 uppercase">Loading dashboard</p>
      </div>
    </div>
  );
}
