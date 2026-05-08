"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";

const defaultMessages = [
  "analyzing opportunities",
  "validating market",
  "creating roadmap",
  "generating strategy",
];

type AIThinkingStateProps = {
  messages?: string[];
};

export function AIThinkingState({ messages = defaultMessages }: AIThinkingStateProps): React.JSX.Element {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % messages.length);
    }, 1700);

    return () => window.clearInterval(id);
  }, [messages.length]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="relative overflow-hidden rounded-xl border border-white/15 bg-white/[0.03] p-space-sm"
    >
      <motion.div
        className="pointer-events-none absolute -left-8 top-1/2 h-16 w-16 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,_rgba(191,157,74,0.45)_0%,_rgba(191,157,74,0)_72%)] blur-xl"
        animate={{ opacity: [0.45, 0.8, 0.45], scale: [1, 1.08, 1] }}
        transition={{ duration: 2.2, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
      />

      <div className="flex items-center gap-space-sm">
        <motion.div
          className="h-2.5 w-2.5 rounded-full bg-primary"
          animate={{ boxShadow: ["0 0 0px rgba(191,157,74,0.2)", "0 0 14px rgba(191,157,74,0.95)", "0 0 0px rgba(191,157,74,0.2)"] }}
          transition={{ duration: 1.6, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
        />

        <div className="relative h-6 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.p
              key={messages[index]}
              initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              className="text-body-sm lowercase tracking-[0.02em] text-white/84"
            >
              {messages[index]}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>

      <div className="mt-space-sm">
        <div className="grid grid-cols-4 gap-space-2xs">
          {messages.map((message, step) => {
            const isActive = step === index;
            const isCompleted = step < index;

            return (
              <div key={message} className="space-y-1">
                <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    className="h-1.5 rounded-full bg-aurora-line"
                    initial={false}
                    animate={{
                      width: isActive || isCompleted ? "100%" : "0%",
                      opacity: isActive || isCompleted ? 1 : 0.45,
                    }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
                <p className="truncate text-[0.68rem] lowercase tracking-[0.01em] text-white/45">{message}</p>
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
