"use client";

import { motion } from "framer-motion";
import Link from "next/link";

import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function CTASection(): React.JSX.Element {
  return (
    <Section id="cta" className="pb-space-3xl pt-space-2xl">
      <Container>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          viewport={{ once: true, amount: 0.4 }}
        >
          <Card variant="spotlight" className="glass-shine overflow-hidden p-space-xl text-center md:p-space-2xl">
            <p className="text-kicker">Ready to launch with precision?</p>
            <h2 className="mt-space-sm uppercase text-white">Turn every release into measurable momentum</h2>
            <p className="mx-auto mt-space-md max-w-2xl text-body text-white/65">
              Join the private beta and give your AI team a premium command center for strategy, execution, and
              growth telemetry.
            </p>
            <div className="mt-space-xl flex flex-wrap items-center justify-center gap-space-sm">
              <Link href="/dashboard" className={cn(buttonVariants({ variant: "luxe", size: "xl" }))}>
                Request Early Access
              </Link>
              <Link href="/dashboard" className={cn(buttonVariants({ variant: "outline", size: "xl" }))}>
                Book a Demo
              </Link>
            </div>
          </Card>
        </motion.div>
      </Container>
    </Section>
  );
}
