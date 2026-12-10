interface HowItWorksProps {
  watch?: boolean;
}

// A real sequence, so it keeps its numbers. No widgets: the room demo below is
// the page's one moving moment.
export function HowItWorks({ watch = false }: HowItWorksProps) {
  const steps = [
    { title: 'Make a room.', body: 'A name. A link. You’re in.' },
    {
      title: 'Bring your people.',
      body: 'Share the link, not your headphones.',
    },
    {
      title: watch ? 'Watch it together.' : 'Find your next favourite.',
      body: watch
        ? 'Everyone adds. Everyone watches.'
        : 'Everyone adds. Everyone listens.',
    },
  ];

  return (
    <section
      id="how-it-works"
      aria-label={
        watch ? 'Start watching together' : 'Start listening together'
      }
      className="py-6 sm:py-8"
    >
      <ol className="grid gap-5 sm:grid-cols-3 sm:gap-8">
        {steps.map((step, index) => (
          <li key={step.title} className="flex items-start gap-3.5">
            <span
              aria-hidden="true"
              className="border-theme bg-theme-surface font-pixel dark:text-secondary inline-flex size-7 shrink-0 items-center justify-center rounded-lg border text-xs text-cyan-800"
            >
              {index + 1}
            </span>
            <div>
              <h2 className="font-pixel text-theme text-base normal-case sm:text-lg">
                {step.title}
              </h2>
              <p className="text-theme-muted mt-1 text-sm leading-relaxed">
                {step.body}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
