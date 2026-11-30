import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

export const GUIDE_PATH = '/guides/compare-cashback.html';
export const GUIDE_TEMPLATE = resolve(
  dirname(fileURLToPath(import.meta.url)),
  'pages/compare-cashback.html',
);

/** Render static, crawlable help with the same public origin as the app. */
export function guideHtml(origin: string): string {
  const url = `${origin}${GUIDE_PATH}`;
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${url}#page`,
        url,
        name: 'Как сравнивать кэшбек разных банков перед покупкой',
        inLanguage: 'ru',
        isPartOf: { '@id': `${origin}/#website` },
        about: { '@id': `${origin}/#app` },
        breadcrumb: { '@id': `${url}#breadcrumb` },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Percenta', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: 'Как сравнивать кэшбек', item: url },
        ],
      },
    ],
  };
  return readFileSync(GUIDE_TEMPLATE, 'utf8')
    .replaceAll('{{ORIGIN}}', origin)
    .replace('{{SCHEMA}}', JSON.stringify(schema).replaceAll('<', '\\u003c'));
}
