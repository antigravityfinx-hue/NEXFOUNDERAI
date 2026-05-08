"use client";

import { motion } from "framer-motion";

import type { RoadmapGenerationOutput } from "@/lib/ai/schemas";

type MVPRoadmapProps = {
  roadmap: RoadmapGenerationOutput;
};

type WeeklyMilestone = {
  weekLabel: string;
  phase: string;
  progress: number;
  summary: string;
  tasks: string[];
};

function buildWeeklyMilestones(roadmap: RoadmapGenerationOutput): WeeklyMilestone[] {
  let weekCursor = 1;

  return roadmap.phases.flatMap((phase) => {
    const sourceTasks = [...phase.deliverables, ...phase.goals].filter(Boolean);
    const totalWeeks = Math.max(1, phase.durationWeeks);

    return Array.from({ length: totalWeeks }, (_, index) => {
      const progress = Math.round(((index + 1) / totalWeeks) * 100);
      const primaryTask = sourceTasks[index % sourceTasks.length] || phase.phase;
      const secondaryTask = sourceTasks[(index + 1) % sourceTasks.length] || primaryTask;

      const milestone: WeeklyMilestone = {
        weekLabel: `Week ${weekCursor}`,
        phase: phase.phase,
        progress,
        summary: primaryTask,
        tasks: [primaryTask, secondaryTask].filter((task, taskIndex, tasks) => tasks.indexOf(task) === taskIndex),
      };

      weekCursor += 1;
      return milestone;
    });
  });
}

export function MVPRoadmap({ roadmap }: MVPRoadmapProps): React.JSX.Element {
  const milestones = buildWeeklyMilestones(roadmap);

  return (
    <div className="space-y-space-sm">
      <div className="rounded-xl border border-white/10 bg-white/[0.03] px-space-sm py-space-sm">
        <div className="mb-space-xs flex items-center justify-between">
          <p className="text-body-sm text-white/55">MVP Roadmap Timeline</p>
          <p className="text-body-sm text-primary">{milestones.length} weeks</p>
        </div>
        <div className="flex gap-space-2xs overflow-hidden">
          {milestones.map((milestone, index) => (
            <motion.div
              key={`${milestone.weekLabel}-${milestone.phase}`}
              initial={{ opacity: 0, scaleX: 0.4 }}
              animate={{ opacity: 1, scaleX: 1 }}
              transition={{ delay: index * 0.03, duration: 0.28 }}
              className="h-1.5 flex-1 rounded-full bg-white/10"
            >
              <div
                className="h-1.5 rounded-full bg-aurora-line"
                style={{ width: `${Math.max(18, milestone.progress)}%` }}
              />
            </motion.div>
          ))}
        </div>
      </div>

      <div className="space-y-space-sm">
        {milestones.map((milestone, index) => (
          <motion.article
            key={`${milestone.weekLabel}-${milestone.phase}-card`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] p-space-sm shadow-card transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-float"
          >
            <div className="pointer-events-none absolute inset-y-0 left-0 w-px bg-gradient-to-b from-transparent via-primary/80 to-transparent" />

            <div className="flex flex-wrap items-start justify-between gap-space-sm">
              <div>
                <p className="text-kicker">{milestone.weekLabel}</p>
                <h3 className="mt-space-2xs text-title-sm uppercase text-white">{milestone.phase}</h3>
              </div>
              <div className="rounded-full border border-white/10 bg-white/[0.04] px-space-sm py-[0.35rem] text-body-sm text-primary">
                {milestone.progress}%
              </div>
            </div>

            <p className="mt-space-sm text-body-sm leading-relaxed text-white/80">{milestone.summary}</p>

            <div className="mt-space-sm grid gap-space-xs md:grid-cols-2">
              {milestone.tasks.map((task) => (
                <div key={task} className="rounded-lg border border-white/10 bg-surface-2/50 px-space-sm py-space-xs">
                  <p className="text-body-sm text-white/72">{task}</p>
                </div>
              ))}
            </div>
          </motion.article>
        ))}
      </div>
    </div>
  );
}