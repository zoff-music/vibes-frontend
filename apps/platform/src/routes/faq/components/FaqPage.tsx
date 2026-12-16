import { useURLLocation } from '@kasperrt/smolter/preact';
import {
  ArrowRightIcon,
  LinkButton,
  SearchIcon,
  TableOfContents,
} from '@vibes/ui/web';
import { useEffect, useMemo, useState } from 'preact/compat';
import { SitePage } from '../../../components/layout/SitePage';
import { faqTopics } from '../../../seo/pages/faq';
import { FaqItem } from './FaqItem';

function matches(query: string, text: string) {
  return text.toLowerCase().includes(query);
}

export function FaqPage() {
  const [query, setQuery] = useState('');
  const { hash } = useURLLocation();
  // The server never receives a fragment, so the initial router state may
  // have no hash even when the browser has scrolled to a question.
  useEffect(() => {
    const openAnswer = (fragment: string) => {
      if (!fragment) return;
      const answer = document.getElementById(fragment.slice(1));
      if (answer instanceof HTMLDetailsElement) answer.open = true;
    };
    const onHashChange = () => openAnswer(window.location.hash);
    openAnswer(hash || window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [hash]);
  const term = query.trim().toLowerCase();
  const topics = useMemo(
    () =>
      faqTopics
        .map((topic) => ({
          ...topic,
          questions: term
            ? topic.questions.filter(
                (item) =>
                  matches(term, item.question) || matches(term, item.answer),
              )
            : topic.questions,
        }))
        .filter((topic) => topic.questions.length > 0),
    [term],
  );
  const links = useMemo(
    () =>
      faqTopics.map(({ id, title }) => ({
        id,
        label: title,
        count: topics.find((topic) => topic.id === id)?.questions.length ?? 0,
      })),
    [topics],
  );
  const total = topics.reduce((sum, topic) => sum + topic.questions.length, 0);

  return (
    <SitePage>
      <header className="mx-auto max-w-3xl pt-8 pb-8 text-center sm:pt-12 sm:pb-10">
        <p className="font-pixel text-2xs tracking-label dark:text-primary mb-3 text-pink-700">
          HELP &amp; FAQ
        </p>
        <h1 className="font-pixel text-4xl leading-tight tracking-tight normal-case sm:text-5xl">
          Zoff FAQ
        </h1>
        <p className="text-theme-muted mx-auto mt-4 max-w-xl leading-relaxed sm:text-lg">
          Find out how to share a music room, host a YouTube watch party, manage
          the queue or connect your devices.
        </p>
        <search className="mx-auto mt-7 block max-w-xl">
          <label htmlFor="faq-search" className="sr-only">
            Search questions
          </label>
          <div className="border-theme bg-theme-surface focus-within:border-secondary focus-within:ring-secondary/30 flex h-12 items-center gap-3 rounded-xl border px-4 shadow-xs transition-shadow focus-within:ring-2">
            <SearchIcon
              aria-hidden="true"
              className="text-theme-muted size-5 shrink-0"
            />
            <input
              id="faq-search"
              type="search"
              value={query}
              onInput={(event) => setQuery(event.currentTarget.value)}
              placeholder="Search, e.g. “remote” or “playlist”"
              autoComplete="off"
              className="text-theme placeholder:text-theme-subtle h-full min-w-0 flex-1 bg-transparent text-base focus:outline-none"
            />
          </div>
          <p role="status" className="text-theme-muted mt-3 text-sm">
            {term
              ? `${total} ${total === 1 ? 'answer' : 'answers'} for “${query.trim()}”`
              : ''}
          </p>
        </search>
      </header>

      <div className="grid gap-10 pb-16 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-14">
        <TableOfContents
          items={links}
          label="FAQ topics"
          className="lg:sticky lg:top-20 lg:self-start"
        />

        <div className="min-w-0 space-y-14">
          {topics.map((topic) => (
            <section
              key={topic.id}
              id={topic.id}
              aria-labelledby={`${topic.id}-heading`}
              tabIndex={-1}
              className="scroll-mt-16 focus:outline-none [&_details]:scroll-mt-16"
            >
              <h2
                id={`${topic.id}-heading`}
                className="font-pixel text-2xl tracking-tight normal-case sm:text-3xl"
              >
                {topic.title}
              </h2>
              <p className="text-theme-muted mt-2">{topic.summary}</p>
              <div className="mt-6 space-y-3">
                {topic.questions.map((item) => (
                  <FaqItem
                    key={item.id}
                    item={item}
                    forceOpen={Boolean(term)}
                  />
                ))}
              </div>
            </section>
          ))}

          {topics.length === 0 && (
            <div className="border-theme bg-theme-surface rounded-3xl border p-8 text-center">
              <p className="font-pixel text-xl normal-case">
                Nothing matches “{query.trim()}”
              </p>
              <p className="text-theme-muted mt-2">
                Try a shorter word, or browse the topics.
              </p>
            </div>
          )}

          <section
            aria-labelledby="faq-start-heading"
            className="border-theme bg-theme-surface flex flex-col items-start gap-5 rounded-3xl border p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8"
          >
            <div>
              <h2
                id="faq-start-heading"
                className="font-pixel text-2xl tracking-tight normal-case"
              >
                The quickest answer is a room
              </h2>
              <p className="text-theme-muted mt-2">
                Free, no account, ready in seconds.
              </p>
            </div>
            <LinkButton
              to="/rooms/create"
              prefetch="intent"
              variant="primary"
              className="min-h-12 shrink-0 gap-3"
            >
              Start a room
              <ArrowRightIcon aria-hidden="true" className="size-4" />
            </LinkButton>
          </section>
        </div>
      </div>
    </SitePage>
  );
}
