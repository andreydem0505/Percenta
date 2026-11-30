import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Plugin } from 'vite';
import { GUIDE_PATH } from '../seo/guide';

const pages = [
  { file: 'legal/privacy.html', goal: 'privacy_page_open' },
  { file: GUIDE_PATH.slice(1), goal: 'guide_page_open' },
] as const;

export function staticPageAnalyticsHtml(html: string, counterId: number, goal: string): string {
  if (html.includes('data-percenta-page-analytics')) return html;
  const snippet = `<script data-percenta-page-analytics>
    (() => {
      if (location.protocol !== 'https:' || /^(localhost|127\\..*|\\[?::1\\]?)$|\\.localhost$/i.test(location.hostname)) return;
      if (window.__percentaPageTracked) return;
      window.__percentaPageTracked = true;
      window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
      window.ym.l = Date.now();
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://mc.yandex.ru/metrika/tag.js';
      document.head.appendChild(script);
      window.ym(${counterId}, 'init', { clickmap: false, ecommerce: false, webvisor: false, trackLinks: true, accurateTrackBounce: true });
      window.ym(${counterId}, 'reachGoal', ${JSON.stringify(goal)});
    })();
  </script>`;
  return html.replace('</head>', `${snippet}</head>`);
}

/** Public files are copied outside Rollup's bundle, so patch the written HTML. */
export function staticPagesAnalytics(counterId: number | null): Plugin {
  let outputDirectory: string;
  return {
    name: 'static-pages-analytics',
    apply: 'build',
    configResolved(config) {
      outputDirectory = path.resolve(config.root, config.build.outDir);
    },
    async writeBundle() {
      if (!counterId) return;
      await Promise.all(
        pages.map(async ({ file, goal }) => {
          const filename = path.join(outputDirectory, file);
          const html = await readFile(filename, 'utf8');
          await writeFile(filename, staticPageAnalyticsHtml(html, counterId, goal));
        }),
      );
    },
  };
}
