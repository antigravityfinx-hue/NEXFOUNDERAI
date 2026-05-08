import { Container } from "@/components/layout/container";

export function SiteFooter(): React.JSX.Element {
  return (
    <footer className="border-t border-white/10 py-8">
      <Container className="flex flex-col items-start justify-between gap-4 text-xs text-white/50 md:flex-row md:items-center">
        <p>© {new Date().getFullYear()} NexFounder. Precision launch operations.</p>
        <p>Designed for high-growth AI operators.</p>
      </Container>
    </footer>
  );
}
