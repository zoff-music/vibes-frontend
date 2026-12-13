import { siteUrl } from '../../seo/metadata';
import { faqTopics } from '../../seo/pages/faq';

const sections = ['# Zoff FAQ', `[Search the FAQ on Zoff](${siteUrl}/faq)`];
for (const topic of faqTopics) {
  sections.push(`## ${topic.title}`);
  for (const { question, answer, guide } of topic.questions) {
    sections.push(`### ${question}`, answer);
    if (guide) sections.push(`[${guide.label}](${siteUrl}${guide.to})`);
  }
}
const markdown = `${sections.join('\n\n')}\n`;

export function loader() {
  return new Response(markdown, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      Link: `<${siteUrl}/faq>; rel="canonical", </llms.txt>; rel="describedby"`,
    },
  });
}
