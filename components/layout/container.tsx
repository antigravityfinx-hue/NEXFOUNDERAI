import * as React from "react";

import { cn } from "@/lib/utils";

type ContainerProps = React.HTMLAttributes<HTMLDivElement>;

export function Container({ className, ...props }: ContainerProps): React.JSX.Element {
  return <div className={cn("container w-full", className)} {...props} />;
}
