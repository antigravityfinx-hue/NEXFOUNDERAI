"use client";

import { motion } from "framer-motion";

import type { TechStackRecommendationOutput } from "@/lib/ai/schemas";

type TechStackRecommendationProps = {
  recommendation: TechStackRecommendationOutput;
};

type StackGroupProps = {
  title: string;
  items: string[];
};

function StackGroup({ title, items }: StackGroupProps): React.JSX.Element {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.035] p-space-sm">
      <p className="text-kicker">{title}</p>
      <div className="mt-space-sm flex flex-wrap gap-space-2xs">
        {items.map((item) => (
          <span
            key={`${title}-${item}`}
            className="rounded-full border border-white/10 bg-white/[0.05] px-space-sm py-1 text-body-sm text-white/82 shadow-inner-glass"
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

export function TechStackRecommendation({ recommendation }: TechStackRecommendationProps): React.JSX.Element {
  return (
    <div className="space-y-space-sm">
      <div className="grid gap-space-sm md:grid-cols-2">
        {[
          { title: "Frontend", items: recommendation.frontend },
          { title: "Backend", items: recommendation.backend },
          { title: "Database", items: recommendation.database },
          { title: "Deployment", items: recommendation.infrastructure },
          { title: "AI Provider", items: recommendation.aiTools },
        ].map((group, index) => (
          <motion.div
            key={group.title}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.06, duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ y: -3 }}
            className={group.title === "AI Provider" ? "md:col-span-2" : ""}
          >
            <StackGroup title={group.title} items={group.items} />
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.36 }}
        className="glass-panel-strong rounded-xl p-space-sm"
      >
        <p className="text-kicker">Rationale</p>
        <p className="mt-space-xs text-body-sm leading-relaxed text-white/82">{recommendation.justification}</p>
      </motion.div>
    </div>
  );
}
