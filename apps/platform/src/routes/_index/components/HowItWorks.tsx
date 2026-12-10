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
      className="py-4 sm:py-6"
    >
      <ol className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        {steps.map((step, index) => (
          <li
            key={step.title}
            className="border-theme bg-theme-surface flex flex-col gap-3 rounded-2xl border p-5 sm:p-6"
          >
            <span
              aria-hidden="true"
              className="border-theme bg-theme-elevated font-pixel dark:text-secondary inline-flex size-7 items-center justify-center rounded-lg border text-xs text-cyan-800"
            >
              {index + 1}
            </span>
            <div>
              <h2 className="font-pixel text-theme text-lg normal-case">
                {step.title}
              </h2>
              <p className="text-theme-muted mt-1.5 text-sm leading-relaxed">
                {step.body}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
