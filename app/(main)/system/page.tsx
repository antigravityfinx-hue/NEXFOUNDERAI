import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const spacingTokens = [
  "space-2xs",
  "space-xs",
  "space-sm",
  "space-md",
  "space-lg",
  "space-xl",
  "space-2xl",
  "space-3xl",
];

export default function SystemPage(): React.JSX.Element {
  return (
    <div className="bg-aurora">
      <Section className="pb-space-xl pt-space-2xl">
        <Container>
          <p className="text-kicker">NexFounder</p>
          <h1 className="max-w-4xl uppercase text-white">Design System</h1>
          <p className="mt-space-md max-w-2xl text-body text-white/65">
            A live reference for typography, spacing, gradients, shadows, glass surfaces, and reusable components.
          </p>
        </Container>
      </Section>

      <Section className="py-space-xl">
        <Container className="grid gap-space-sm lg:grid-cols-2">
          <Card variant="default">
            <CardHeader>
              <CardTitle>Typography Scale</CardTitle>
              <CardDescription>Display to caption hierarchy.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-space-sm">
              <p className="text-display-md uppercase text-white">Display Md</p>
              <p className="text-title-lg uppercase text-white">Title Lg</p>
              <p className="text-title-md uppercase text-white">Title Md</p>
              <p className="text-body text-white/75">Body text for high legibility in dense product surfaces.</p>
              <p className="text-caption text-white/60">Caption / metadata label</p>
            </CardContent>
          </Card>

          <Card variant="glass">
            <CardHeader>
              <CardTitle>Spacing Tokens</CardTitle>
              <CardDescription>Consistent rhythm across modules.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-space-xs">
              {spacingTokens.map((token) => (
                <div key={token} className="flex items-center justify-between rounded-md border border-white/10 px-space-sm py-space-xs">
                  <span className="text-body-sm text-white/75">{token}</span>
                  <span className="text-body-sm text-white/50">var(--{token})</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </Container>
      </Section>

      <Section className="py-space-xl">
        <Container className="grid gap-space-sm lg:grid-cols-3">
          <Card variant="elevated" interactive>
            <CardHeader>
              <CardTitle>Color + Gradient</CardTitle>
              <CardDescription>Brand gold and cyan with restrained luminosity.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-28 rounded-lg bg-aurora-gold" />
              <div className="mt-space-sm h-2 rounded-full bg-aurora-line" />
            </CardContent>
          </Card>

          <Card variant="spotlight" interactive>
            <CardHeader>
              <CardTitle>Shadow Stack</CardTitle>
              <CardDescription>Depth tuned for futuristic premium surfaces.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-space-sm">
              <div className="rounded-lg border border-white/10 bg-surface-2 p-space-sm shadow-card">shadow-card</div>
              <div className="rounded-lg border border-white/10 bg-surface-2 p-space-sm shadow-glow">shadow-glow</div>
              <div className="rounded-lg border border-white/10 bg-surface-2 p-space-sm shadow-float">shadow-float</div>
            </CardContent>
          </Card>

          <Card variant="glass" interactive>
            <CardHeader>
              <CardTitle>Glass Utilities</CardTitle>
              <CardDescription>Translucent panels and reflective sheen.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-space-sm">
              <div className="glass-panel rounded-lg p-space-sm">glass-panel</div>
              <div className="glass-panel-strong rounded-lg p-space-sm">glass-panel-strong</div>
              <div className="glass-panel glass-shine rounded-lg p-space-sm">glass-shine</div>
            </CardContent>
          </Card>
        </Container>
      </Section>

      <Section className="pb-space-3xl pt-space-xl">
        <Container>
          <Card variant="default" className="space-y-space-lg">
            <CardHeader>
              <CardTitle>Button Variants</CardTitle>
              <CardDescription>Reusable actions across marketing and product surfaces.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-space-sm">
              <Button variant="default">Default</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="glass">Glass</Button>
              <Button variant="luxe">Luxe</Button>
            </CardContent>
          </Card>
        </Container>
      </Section>
    </div>
  );
}
