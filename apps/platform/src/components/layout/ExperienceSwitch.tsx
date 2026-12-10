import { Link, useURLLocation as useLocation } from '@kasperrt/smolter/preact';
import type { RoomType } from '@vibes/models';
import { classNames } from '@vibes/shared';
import { useExperience } from '../../hooks/useExperience';

export function ExperienceSwitch() {
  const experience = useExperience();
  const { pathname, search } = useLocation();
  const path = pathname.replace(/\/+$/, '') || '/';
  const isLandingPage =
    path === '/' || path === '/features/music' || path === '/features/watch';
  const isRoomExplorer = path === '/rooms/explore';

  const experienceHref = (type: RoomType, fallback: string) => {
    if (!isRoomExplorer) return fallback;

    const params = new URLSearchParams(search);

    if (type !== experience) params.delete('from');

    if (type === 'WATCH') {
      params.set('type', 'watch');
    } else {
      params.delete('type');
    }

    const query = params.toString();

    return query ? `${path}?${query}` : path;
  };

  return (
    <nav
      aria-label="Choose your Zoff experience"
      className="experience-selector border-theme bg-theme-surface relative inline-grid grid-cols-2 rounded-xl border p-0.5"
    >
      <span
        aria-hidden="true"
        className={classNames(
          'experience-pill pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc(50%-0.125rem)] rounded-[10px] border border-theme-strong bg-theme-elevated shadow-xs transition-transform duration-150 ease-out motion-reduce:transition-none',
          experience === 'WATCH' && 'translate-x-full',
        )}
      />
      {experiences.map((item) => (
        <Link
          key={item.type}
          to={experienceHref(item.type, item.href)}
          prefetch="intent"
          prefetchData
          preventScrollReset={isRoomExplorer}
          state={{ experienceTransition: isLandingPage }}
          aria-current={experience === item.type ? 'page' : false}
          className={classNames(
            'relative flex h-8 min-w-22 cursor-pointer items-center justify-center gap-1.5 rounded-[10px] border border-transparent px-3.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary',
            experience === item.type
              ? 'text-theme'
              : 'text-theme-muted hover:text-theme',
          )}
        >
          <span
            className={classNames(
              'relative flex items-center gap-1.5',
              item.type === 'WATCH'
                ? 'experience-watch-label'
                : 'experience-music-label',
            )}
          >
            <span
              aria-hidden="true"
              className={classNames(
                'size-1.5 rounded-full transition-colors',
                experience === item.type
                  ? item.type === 'WATCH'
                    ? 'bg-secondary'
                    : 'bg-primary'
                  : 'bg-theme-muted/35',
              )}
            />
            {item.label}
          </span>
        </Link>
      ))}
    </nav>
  );
}

const experiences = [
  { type: 'MUSIC', label: 'Music', href: '/features/music' },
  { type: 'WATCH', label: 'Watch', href: '/features/watch' },
] as const;
