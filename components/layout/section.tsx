import * as React from "react";

import { cn } from "@/lib/utils";

type SectionProps = React.HTMLAttributes<HTMLElement>;

export function Section({ className, ...props }: SectionProps): React.JSX.Element {
  return <section className={cn("relative py-16 md:py-24", className)} {...props} />;
}
