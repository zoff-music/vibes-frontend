import { useThemeStore } from '@vibes/shared/themeStore';
import { SiteFooter, SiteHeader, SiteLayout } from '@vibes/ui/web';
import { type ComponentChildren, render } from 'preact';
import { afterEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import '../../../index.css';
import { landscape, portrait } from '../../../constants/skyline';
import { warmRoomEntry } from '../../../utils/warmRoomEntry';
import type { HomeLoaderData } from '../loader';
import { HomeScreen } from './HomeScreen';

type Smolter = typeof import('@kasperrt/smolter/preact');

const { generate } = vi.hoisted(() => ({ generate: vi.fn() }));
vi.mock('@kasperrt/smolter/preact', async (importOriginal) => ({
  Await: (await importOriginal<Smolter>()).Await,
  useRootData: () => ({ theme: 'auto' }),
  useURLLocation: () => new URL('https://zoff.test/'),
  useNavigationType: () => 'POP',
  useFetcher: () => ({ state: 'idle', load: vi.fn(), submit: vi.fn() }),
  Link: ({ to, children }: { to: string; children: ComponentChildren }) => (
    <a href={to}>{children}</a>
  ),
}));
vi.mock('../../../hooks/useHomeGeneration', () => ({
  useHomeGeneration: () => ({ generating: false, submit: generate }),
}));
vi.mock('../../../utils/warmRoomEntry', () => ({
  warmRoomEntry: vi.fn(),
  warmRoomView: vi.fn(),
}));
vi.mock('../clientAction', () => ({
  preloadHomeAction: vi.fn(async () => {}),
}));
vi.mock('./ReturnToRoom', () => ({ ReturnToRoom: () => null }));
vi.mock('./ProductIntroduction', () => ({
  ProductIntroduction: () => <div className="min-h-screen" />,
}));

const root = document.createElement('div');
const button = (name: string) =>
  page.getByRole('button', { name, exact: true });

function mount(
  overrides: Partial<HomeLoaderData['data']> = {},
  pendingRoomSlug?: string,
) {
  document.body.append(root);
  render(
    <SiteLayout
      header={
        <SiteHeader
          brand="Zoff"
          navigation={<a href="/rooms/explore">Rooms</a>}
        />
      }
      footer={<SiteFooter />}
    >
      <HomeScreen
        {...(pendingRoomSlug && { pendingRoomSlug })}
        navigate={vi.fn()}
        searchParams={new URLSearchParams()}
        data={{
          roomDiscovery: {
            tab: 'public',
            publicPage: { rooms: [], from: 0, to: 0, total: 0, count: 0 },
            library: {
              from: 0,
              entries: [],
              counts: { recent: 0, favourites: 0, mine: 0 },
              rooms: [],
              failed: false,
            },
          },
          providers: ['youtube', 'soundcloud'],
          stats: null,
          ...overrides,
        }}
      />
    </SiteLayout>,
    root,
  );
}

function trainAnimation() {
  const travel = root.querySelector('.night-cars')?.getAnimations()[0];
  if (!travel) throw new Error('The train has no travel animation');
  return travel;
}

afterEach(() => {
  window.scrollTo({ top: 0, behavior: 'instant' });
  render(null, root);
  root.remove();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

it('keeps the web skyline out of the desktop shell without losing room entry', ({
  onTestFinished,
}) => {
  document.documentElement.dataset.shell = 'desktop';
  onTestFinished(() => {
    delete document.documentElement.dataset.shell;
  });
  mount();
  expect(root.querySelector('.night-city')).toBeNull();
  expect(
    page.getByRole('region', { name: 'Join a room' }).element(),
  ).toBeTruthy();
});

it('aligns the headline and room entry with the room list at every screen size', async () => {
  mount();
  const heading = page.getByRole('heading', { level: 1 }).element();
  const entry = page.getByRole('region', { name: 'Join a room' }).element();
  const rooms = page
    .getByRole('region', { name: 'Rooms', exact: true })
    .element();

  for (const width of [390, 768, 1024, 1536]) {
    await page.viewport(width, 900);
    const { left, right } = rooms.getBoundingClientRect();
    expect(heading.getBoundingClientRect().left).toBe(left);
    expect(heading.getBoundingClientRect().right).toBe(right);
    expect(entry.getBoundingClientRect().left).toBe(left);
  }
});

it.for(['light', 'dark'] as const)(
  'keeps the room sheet flush with the footer in %s mode',
  (theme, { onTestFinished }) => {
    const { setTheme, themeId } = useThemeStore.getState();
    onTestFinished(() => setTheme(themeId));
    setTheme(theme);
    mount();
    const sheet = root.querySelector('.night-sheet');
    const layout = root.querySelector('.site-layout');
    if (!sheet || !layout) throw new Error('Missing homepage layout');
    const surface = getComputedStyle(sheet);
    expect(getComputedStyle(layout).backgroundColor).toBe(
      surface.backgroundColor,
    );
    // Ignore commas inside computed color functions.
    const shadows = surface.boxShadow.split(/, (?![^(]*\))/);
    for (const shadow of shadows) expect(shadow).toContain('inset');
  },
);

it('switches the skyline and both trains together without restarting travel', async ({
  onTestFinished,
}) => {
  const { setTheme, themeId } = useThemeStore.getState();
  onTestFinished(() => setTheme(themeId));
  setTheme('light');
  await page.viewport(390, 800);
  mount();

  const art = root.querySelector<HTMLImageElement>('.night-panorama img');
  const cars = root.querySelector('.night-cars');
  const stars = root.querySelector('.night-lights');
  if (!art || !cars || !stars) throw new Error('Missing train scenery');
  const travel = trainAnimation();
  const checkSkyline = async (asset: string) => {
    await expect
      .poll(() => art.currentSrc)
      .toBe(new URL(asset, document.baseURI).href);
    await art.decode();
  };

  await checkSkyline(portrait.light);
  expect(getComputedStyle(stars).display).toBe('none');
  const day = getComputedStyle(cars).backgroundImage;
  expect(day).toContain('day-train.svg');
  await page.viewport(1280, 800);
  await checkSkyline(landscape.light);
  await button('Toggle AI playlist generation').click();
  const express = () => getComputedStyle(cars, '::before');
  await expect.poll(() => express().opacity).toBe('1');
  expect(express().backgroundImage).toBe(day);
  expect(express().backgroundPosition).not.toBe(
    getComputedStyle(cars).backgroundPosition,
  );

  setTheme('dark');
  await checkSkyline(landscape.dark);
  expect(getComputedStyle(stars).display).not.toBe('none');
  expect(getComputedStyle(cars).backgroundImage).toContain('train.webp');
  expect(express().backgroundImage).toContain('express.webp');
  await page.viewport(390, 800);
  await checkSkyline(portrait.dark);
  expect(trainAnimation()).toBe(travel);
});

it.each([390, 1280])(
  'slides the rooms over the scene and pauses it when covered at %i px',
  async (width) => {
    await page.viewport(width, 800);
    mount();
    const scene = page
      .getByRole('region', {
        name: 'Listen to music and watch videos together.',
      })
      .element();
    const handle = button('Scroll between the skyline and rooms').element();
    const header = page.getByRole('banner').element();
    const footer = page.getByRole('contentinfo').element();
    const checkHeader = () => {
      expect(header.getBoundingClientRect().top).toBe(0);
      expect(header.contains(document.elementFromPoint(width / 2, 24))).toBe(
        true,
      );
    };
    const sheet = root.querySelector('.night-sheet');
    if (!sheet) throw new Error('Missing room sheet');
    const curve = Number.parseFloat(
      getComputedStyle(sheet).borderTopLeftRadius,
    );
    expect(curve).toBeGreaterThan(0);
    expect(sheet.getBoundingClientRect().top + curve).toBeLessThanOrEqual(
      scene.getBoundingClientRect().bottom,
    );
    const top = handle.getBoundingClientRect().top;
    const travel = trainAnimation();
    expect(document.documentElement.scrollWidth).toBe(width);
    expect(travel.playState).toBe('running');
    window.scrollTo({ top: 160, behavior: 'instant' });
    checkHeader();
    expect(handle.getBoundingClientRect().top).toBeCloseTo(top - 160, 0);
    expect(scene.getBoundingClientRect().top).toBeCloseTo(0, 0);
    window.scrollTo({ top: top + 50, behavior: 'instant' });
    expect(window.scrollY).toBeGreaterThan(top);
    await expect
      .poll(() =>
        root.querySelector('.night-city')?.getAttribute('data-running'),
      )
      .toBe('false');
    await expect.poll(() => travel.playState).toBe('paused');
    const coveredAt = window.scrollY;
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: 'instant',
    });
    expect(window.scrollY).toBeGreaterThan(coveredAt);
    expect(footer.getBoundingClientRect().bottom).toBeCloseTo(innerHeight, 0);
    checkHeader();
    window.scrollTo({ top: 0, behavior: 'instant' });
    await expect.poll(() => travel.playState).toBe('running');
  },
);

it.each([390, 1280])(
  'clears the whole train and leaves a gap before its next pass at %i px',
  async (width) => {
    await page.viewport(width, 800);
    mount();
    const rail = root.querySelector('.night-rail');
    const train = root.querySelector('.night-cars');
    if (!rail || !train) throw new Error('Missing train or track');
    const travel = trainAnimation();
    travel.pause();
    await travel.ready;
    const timing = travel.effect?.getTiming();
    if (!timing || typeof timing.duration !== 'number') {
      throw new Error('Missing train timing');
    }
    const { duration, delay = 0 } = timing;
    const track = rail.getBoundingClientRect();
    const at = (progress: number) => {
      // Sample the second pass so the initial negative delay has elapsed.
      travel.currentTime = duration * (1 + progress) + delay;
      return train.getBoundingClientRect();
    };
    expect(getComputedStyle(train).backgroundRepeat).toBe('no-repeat');
    expect(at(0).left).toBeCloseTo(track.right, 0);
    const crossing = at(0.5);
    expect(crossing.left).toBeLessThan(track.left);
    expect(crossing.right).toBeGreaterThan(track.right);
    expect(at(0.86).right).toBeLessThanOrEqual(track.left + 0.01);
    expect(at(0.99).right).toBeLessThanOrEqual(track.left + 0.01);
    expect(at(1).left).toBeCloseTo(track.right, 0);
  },
);

it('accelerates on prompt and submit without restarting travel or preloading a player', async () => {
  await page.viewport(390, 800);
  mount();
  const travel = trainAnimation();
  const toggle = button('Toggle AI playlist generation');
  await toggle.click();
  await expect.poll(() => travel.playbackRate).toBe(5);
  window.scrollTo({ top: 720, behavior: 'instant' });
  await expect.poll(() => travel.playState).toBe('paused');
  window.scrollTo({ top: 0, behavior: 'instant' });
  await expect.poll(() => travel.playState).toBe('running');
  await expect.poll(() => travel.playbackRate).toBe(5);
  const train = root.querySelector('.night-cars');
  if (!train) throw new Error('Missing powered train');
  expect(getComputedStyle(train, '::before').backgroundRepeat).toBe(
    'no-repeat',
  );
  expect(warmRoomEntry).not.toHaveBeenCalled();
  await page.getByRole('textbox').fill('Night train synthwave');
  await button('Generate room').click();
  expect(generate).toHaveBeenCalledWith('Night train synthwave');
  await expect.poll(() => travel.playbackRate).toBeGreaterThan(6);
  await toggle.click();
  await expect.poll(() => travel.playbackRate).toBe(1);
  expect(trainAnimation()).toBe(travel);
  expect(travel.playState).toBe('running');
});

it('pans with a mouse, ignores touch and recentres on exit', async () => {
  await page.viewport(1280, 800);
  mount();
  expect(matchMedia('(any-pointer: fine)').matches).toBe(true);
  const sky = button('Launch fireworks over the skyline').element();
  expect(getComputedStyle(sky).cursor).toBe('default');
  const art = root.querySelector<HTMLElement>('.night-panorama');
  if (!art) throw new Error('Missing skyline');
  const position = () => art?.style.getPropertyValue('--pointer-x');
  expect(root.querySelector('[aria-label*="scene animation"]')).toBeNull();
  const point = (pointerType: string) =>
    sky.dispatchEvent(
      new PointerEvent('pointermove', {
        bubbles: true,
        pointerType,
        clientX: 1279,
        clientY: 799,
      }),
    );
  point('touch');
  await new Promise(requestAnimationFrame);
  expect(position()).toBe('');
  await expect
    .poll(async () => {
      point('mouse');
      await new Promise(requestAnimationFrame);
      return position();
    })
    .toBe('1279px');
  await expect.poll(() => getComputedStyle(art).translate).toBe('3px 1.5px');
  document.documentElement.dispatchEvent(new PointerEvent('pointerleave'));
  expect(position()).toBe('');
  expect(trainAnimation().playState).toBe('running');
});

it('fades the track both ways and keeps edge bursts inside the sky', async () => {
  await page.viewport(320, 800);
  mount();
  const toggle = button('Toggle AI playlist generation');
  const track = root.querySelector('.night-sparks');
  if (!track) throw new Error('Missing spark track');
  const opacity = () => Number(getComputedStyle(track).opacity);
  const fading = () => opacity() > 0 && opacity() < 1;
  expect(getComputedStyle(track).display).toBe('none');
  await toggle.click();
  await expect.poll(fading).toBe(true);
  await expect.poll(opacity).toBe(1);
  await toggle.click();
  await expect.poll(fading).toBe(true);
  await expect.poll(() => getComputedStyle(track).display).toBe('none');
  const sky = button('Launch fireworks over the skyline').element();
  for (const clientX of [1, 319]) {
    sky.dispatchEvent(
      new MouseEvent('click', {
        clientX,
        clientY: 300,
        detail: 1,
        bubbles: true,
      }),
    );
    const burst = sky.lastElementChild;
    if (!burst) throw new Error('Missing firework');
    const center = burst.getBoundingClientRect().left;
    expect(center).toBeGreaterThan(49);
    expect(center).toBeLessThan(320 - 49);
  }
});

it.each([320, 390, 1280])(
  'keeps provider links directly under both entry modes at %i px',
  async (width) => {
    await page.viewport(width, 800);
    mount();
    const links = page.getByRole('navigation', { name: 'Media providers' });
    const bounds = () => links.element().getBoundingClientRect();
    const entry = page.getByRole('region', { name: 'Join a room' }).element();
    const top = bounds().top;
    const gap = top - entry.getBoundingClientRect().bottom;
    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThanOrEqual(12);
    expect(bounds().left).toBeGreaterThanOrEqual(0);
    expect(bounds().right).toBeLessThanOrEqual(width);
    for (const name of ['Open YouTube', 'Open SoundCloud']) {
      const mark = links.getByRole('link', { name }).element();
      expect(mark.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    }
    await button('Toggle AI playlist generation').click();
    await expect
      .element(page.getByRole('region', { name: 'Generate a playlist' }))
      .toBeVisible();
    expect(bounds().top).toBeCloseTo(top, 0);
  },
);

it.each([320, 360, 390, 640, 767])(
  'keeps both entry modes readable at %i px',
  async (width) => {
    await page.viewport(width, 800);
    mount();
    await document.fonts.ready;
    const toggle = button('Toggle AI playlist generation');
    const checkEntry = (label: string) => {
      const field = root.querySelector('input');
      if (!field) throw new Error('Missing room entry field');
      const style = getComputedStyle(field);
      const text = document.createElement('canvas').getContext('2d');
      if (!text) throw new Error('Missing text measurer');
      text.font = style.font;
      const available =
        field.getBoundingClientRect().width -
        Number.parseFloat(style.borderLeftWidth) -
        Number.parseFloat(style.borderRightWidth) -
        Number.parseFloat(style.paddingLeft) -
        Number.parseFloat(style.paddingRight);
      expect(style.fontSize).toBe('16px');
      expect(text.measureText(field.placeholder).width).toBeLessThanOrEqual(
        available,
      );
      for (const action of [toggle.element(), button(label).element()]) {
        // Switching modes briefly scales the action. Measure its resting hit area.
        for (const animation of action.getAnimations()) {
          if (animation.effect?.getComputedTiming().endTime !== Infinity) {
            animation.finish();
          }
        }
        const bounds = action.getBoundingClientRect();
        expect(bounds.height).toBeGreaterThanOrEqual(44);
        expect(bounds.right).toBeLessThanOrEqual(width);
      }
    };
    checkEntry('Start a room');
    await toggle.click();
    checkEntry('Generate room');
  },
);

it('keeps room entry interactive while the discovery requests are pending', async () => {
  mount({
    roomDiscovery: new Promise(() => {}),
    providers: new Promise(() => {}),
  });
  const input = page.getByRole('combobox');
  await input.fill('summer');
  await expect.element(input).toHaveValue('summer');
  expect(
    root.querySelector('[aria-label="Rooms"][aria-busy="true"]'),
  ).not.toBeNull();
  await button('Toggle AI playlist generation').click();
  await expect.element(button('Generate room')).toBeEnabled();
});

it('locks just the join controls while another room is opening', async () => {
  mount({}, 'midnight');
  await expect.element(button('Joining…')).toBeDisabled();
  const link = page.getByRole('link', { name: 'Open YouTube' }).element();
  expect(getComputedStyle(link).pointerEvents).toBe('auto');
});

it('cycles between listening and watching without replacing the room entry', async () => {
  await page.viewport(390, 844);
  mount();
  const heading = page.getByRole('heading', {
    name: 'Listen to music and watch videos together.',
    level: 1,
  });
  const hero = heading.element();
  const input = page.getByRole('combobox');
  const field = input.element();
  const visibleHeadline = () =>
    hero.querySelector('.sr-only') ? '' : hero.textContent;
  expect(visibleHeadline()).toBe('Listen to music together.');
  await input.fill('night train');
  for (const phrase of [
    'Watch videos together.',
    'Listen to music together.',
  ]) {
    await expect.poll(visibleHeadline, { timeout: 12_000 }).toBe(phrase);
    expect(heading.element()).toBe(hero);
    expect(input.element()).toBe(field);
    await expect.element(input).toHaveValue('night train');
  }
});

it('respects a change in reduced motion while the homepage is open', async () => {
  const original = window.matchMedia.bind(window);
  const motion = new EventTarget();
  let reduce = true;
  Object.defineProperty(motion, 'matches', { get: () => reduce });
  vi.stubGlobal('matchMedia', (query: string) =>
    query === '(prefers-reduced-motion: reduce)' ? motion : original(query),
  );
  mount();
  const sky = button('Launch fireworks over the skyline');
  await expect.element(sky).toBeDisabled();
  reduce = false;
  motion.dispatchEvent(new Event('change'));
  await expect.element(sky).toBeEnabled();
  reduce = true;
  motion.dispatchEvent(new Event('change'));
  await expect.element(sky).toBeDisabled();
});

it('reveals keyboard focus when returning to the hero from the room list', async () => {
  await page.viewport(390, 800);
  mount();
  window.scrollTo({ top: 650, behavior: 'instant' });
  await expect.poll(() => trainAnimation().playState).toBe('paused');
  const field = root.querySelector('input');
  field?.focus({ preventScroll: true });
  await expect.poll(() => window.scrollY).toBe(0);
});
