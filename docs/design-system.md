# LaunchPilot AI Design System

Style direction: minimal futuristic luxury inspired by Linear, Vercel, and Stripe.

## Typography Scale

- `text-display-xl`: Hero headlines for desktop
- `text-display-lg`: Hero headlines for tablet
- `text-display-md`: Primary section headers
- `text-title-lg`: Section titles
- `text-title-md`: Card and module titles
- `text-title-sm`: Subsection labels
- `text-body`: Default paragraph text
- `text-body-sm`: Secondary text and supporting copy
- `text-caption`: Eyebrow labels and metadata

## Spacing System

- `space-2xs`: 0.25rem
- `space-xs`: 0.5rem
- `space-sm`: 0.75rem
- `space-md`: 1rem
- `space-lg`: 1.5rem
- `space-xl`: 2rem
- `space-2xl`: 3rem
- `space-3xl`: 4rem

## Color Tokens

Core semantic tokens are mapped in CSS variables and exposed in Tailwind:

- Background: `background`, `foreground`
- Surfaces: `surface-1`, `surface-2`, `surface-3`
- Brand accents: `brand-gold`, `brand-cyan`
- UI tokens: `border`, `input`, `ring`, `card`, `muted`, `accent`, `primary`, `secondary`

## Gradient Presets

- `bg-luxury-radial`: global atmospheric background
- `bg-aurora-gold`: accent section gradient
- `bg-aurora-line`: horizontal highlight line
- `bg-glass-sheen`: subtle reflective overlay
- Utility `bg-aurora`: layered premium background stack

## Shadows

- `shadow-glow`: brand glow with deep ambient depth
- `shadow-card`: elevated card depth
- `shadow-float`: stronger hover elevation
- `shadow-inner-glass`: inset glass border glow

## Reusable Card Styles

Card variants in `components/ui/card.tsx`:

- `default`: base premium surface
- `elevated`: stronger glow and depth
- `glass`: translucent glass panel
- `spotlight`: gradient outline treatment

Related primitives:

- `CardHeader`
- `CardTitle`
- `CardDescription`
- `CardContent`

## Button Variants

Button variants in `components/ui/button.tsx`:

- `default`
- `secondary`
- `ghost`
- `outline`
- `glass`
- `luxe`

Button sizes:

- `sm`, `default`, `lg`, `xl`, `icon`

## Glassmorphism Utilities

- `.glass-panel`: standard translucent panel
- `.glass-panel-strong`: stronger glass treatment
- `.glass-shine`: reflective sheen overlay
- `.border-gradient`: premium gradient border helper

## Usage Guidance

- Keep interactive states subtle and precise.
- Prefer restrained motion and high contrast text.
- Use gold and cyan accents sparsely for focal hierarchy.
