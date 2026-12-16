import { classNames } from '@vibes/shared';
import { issueReportLink } from '@vibes/ui/shared';
import { ExternalLinkIcon, ProviderMark } from '@vibes/ui/web';
import { useEffect, useState } from 'preact/compat';
import zoffLogo from '../../assets/logo-header-128.webp';
import youtubeDark from '../../assets/providers/developed-with-youtube-dark.png';
import youtubeLight from '../../assets/providers/developed-with-youtube-light.png';
import { desktopBridge } from '../../utils/desktopBridge';
import { FormSection } from './controls';
import { DesktopUpdateSettings } from './DesktopUpdateSettings';
import { focusRing } from './desktopStyles';

const providerTile =
  'border-theme bg-theme hover:bg-theme-hover flex flex-col items-center gap-2 rounded-lg border px-3 pt-2 pb-3 text-center transition-colors';

const links = [
  {
    label: 'Zoff Website',
    description: 'Listen and watch together, anywhere.',
    href: 'https://zoff.me',
  },
  {
    label: 'Help & FAQ',
    description: 'Rooms, playback, and getting started.',
    href: 'https://zoff.me/faq',
  },
  { ...issueReportLink, id: 'setting-report-issue' },
  {
    label: 'Privacy Policy',
    description: 'How Zoff handles your information.',
    href: 'https://zoff.me/privacy-policy',
  },
  {
    label: 'Terms of Service',
    description: 'The terms for using Zoff.',
    href: 'https://zoff.me/terms-of-service',
  },
] as const;

export function AboutSettings() {
  const [version, setVersion] = useState<string | null>(null);
  useEffect(() => {
    setVersion(desktopBridge()?.version ?? null);
  }, []);

  return (
    <>
      <section
        id="setting-about-app"
        tabIndex={-1}
        aria-labelledby="about-zoff-title"
        className="flex flex-col items-center gap-3 py-5 text-center outline-none"
      >
        <img
          src={zoffLogo}
          alt=""
          width={80}
          height={80}
          className="size-20 object-contain"
        />
        <div>
          <h2
            id="about-zoff-title"
            className="text-theme text-2xl font-semibold tracking-tight"
          >
            Zoff
          </h2>
          <p className="text-theme-muted mt-1 text-sm">
            A shared queue. A room for everyone.
          </p>
        </div>
        <p className="text-theme-muted text-xs">
          Zoff Desktop{version && <span> · Version {version}</span>}
        </p>
      </section>

      <DesktopUpdateSettings />
      <FormSection id="setting-about-help" title="Explore & Support">
        {links.map((link) => (
          <a
            key={link.href}
            {...('id' in link && { id: link.id })}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className={classNames(
              'hover:bg-theme-hover flex items-center gap-4 px-4 py-3 transition-colors',
              focusRing,
            )}
          >
            <span className="min-w-0 flex-1">
              <span className="text-theme text-ui block font-medium">
                {link.label}
              </span>
              <span className="text-theme-muted text-caption mt-0.5 block">
                {link.description}
              </span>
            </span>
            <ExternalLinkIcon className="text-theme-muted size-4 shrink-0" />
          </a>
        ))}
      </FormSection>

      <FormSection
        id="setting-about-providers"
        title="Playback Services"
        footer="Zoff is an independent app and is not endorsed by YouTube or SoundCloud."
      >
        <div className="grid grid-cols-2 gap-3 p-3">
          <a
            href="https://www.youtube.com/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Developed with YouTube — visit YouTube"
            className={classNames(providerTile, focusRing)}
          >
            <span className="flex h-14 items-center">
              <img
                src={youtubeDark}
                alt="Developed with YouTube"
                width={280}
                height={100}
                className="block h-14 w-auto max-w-full dark:hidden"
              />
              <img
                src={youtubeLight}
                alt="Developed with YouTube"
                width={280}
                height={100}
                className="hidden h-14 w-auto max-w-full dark:block"
              />
            </span>
            <span className="text-theme-muted text-caption leading-snug">
              Video search and playback in Music and Watch rooms.
            </span>
          </a>
          <a
            href="https://soundcloud.com/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="SoundCloud — visit SoundCloud"
            className={classNames(providerTile, focusRing)}
          >
            <span className="flex h-14 items-center">
              <ProviderMark provider="soundcloud" className="h-7 w-auto" />
            </span>
            <span className="text-theme-muted text-caption leading-snug">
              Tracks through SoundCloud’s official player in Music rooms.
            </span>
          </a>
        </div>
      </FormSection>
    </>
  );
}
