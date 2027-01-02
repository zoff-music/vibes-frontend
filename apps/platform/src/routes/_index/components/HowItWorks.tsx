import { TextLink } from '../../../components/layout/TextLink';

export function HowItWorks() {
  const steps = [
    {
      title: 'Start a room',
      body: (
        <>
          Name your <TextLink to="/rooms/create">music room</TextLink> or{' '}
          <TextLink to="/rooms/create?type=watch">YouTube watch room</TextLink>.
        </>
      ),
    },
    {
      title: 'Invite your friends',
      body: (
        <>
          Share the link or QR code to{' '}
          <TextLink to="/discovery/listening">listen together</TextLink> or{' '}
          <TextLink to="/discovery/watching">watch YouTube in sync</TextLink>.
        </>
      ),
    },
    {
      title: 'Pick what plays next',
      body: 'Add YouTube videos or queue songs from YouTube and SoundCloud. Vote and chat as you go.',
    },
  ];

  return (
    <section
      id="how-it-works"
      data-measure="steps"
      aria-label="How to listen or watch together"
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
