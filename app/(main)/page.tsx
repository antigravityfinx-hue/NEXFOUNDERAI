import { HeroSection } from "@/components/sections/hero";

export default function HomePage(): React.JSX.Element {
  return (
    <div className="home-no-scroll relative flex min-h-[calc(100dvh-4rem)] overflow-hidden md:h-[calc(100dvh-4rem)] md:min-h-0">
      <HeroSection />
    </div>
  );
}
