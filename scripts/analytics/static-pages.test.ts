import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import { staticPageAnalyticsHtml } from './static-pages';
import { guideHtml } from '../seo/guide';

function trackingScript(goal: string) {
  const html = staticPageAnalyticsHtml('<html><head></head><body></body></html>', 123, goal);
  return new DOMParser()
    .parseFromString(html, 'text/html')
    .querySelector('script[data-percenta-page-analytics]')!.textContent!;
}

describe('аналитика статических страниц', () => {
  it.each(['guide_page_open', 'privacy_page_open'])('ставит %s в очередь один раз', (goal) => {
    const ym = vi.fn();
    const appendChild = vi.fn();
    const context = {
      window: { ym },
      location: { protocol: 'https:', hostname: 'percenta.ru' },
      document: { createElement: () => ({}), head: { appendChild } },
    };
    const script = trackingScript(goal);
    runInNewContext(script, context);
    runInNewContext(script, context);
    expect(ym).toHaveBeenCalledTimes(2);
    expect(ym).toHaveBeenLastCalledWith(123, 'reachGoal', goal);
    expect(appendChild).toHaveBeenCalledTimes(1);
    expect(appendChild).toHaveBeenCalledWith({
      async: true,
      src: 'https://mc.yandex.ru/metrika/tag.js',
    });
  });

  it.each([
    ['http:', 'percenta.ru'],
    ['https:', 'localhost'],
    ['https:', '127.0.0.1'],
    ['https:', '[::1]'],
    ['https:', 'dev.localhost'],
  ])('не загружает счётчик на %s//%s', (protocol, hostname) => {
    const ym = vi.fn();
    const createElement = vi.fn();
    runInNewContext(trackingScript('guide_page_open'), {
      window: { ym },
      location: { protocol, hostname },
      document: { createElement },
    });
    expect(ym).not.toHaveBeenCalled();
    expect(createElement).not.toHaveBeenCalled();
  });

  it('сохраняет событие до загрузки асинхронного SDK и не дублирует HTML-вставку', () => {
    const window: { ym?: { a?: unknown[][] } } = {};
    runInNewContext(trackingScript('guide_page_open'), {
      window,
      location: { protocol: 'https:', hostname: 'percenta.ru' },
      document: { createElement: () => ({}), head: { appendChild: vi.fn() } },
    });
    expect(window.ym?.a).toHaveLength(2);
    expect(Array.from(window.ym!.a![1])).toEqual([123, 'reachGoal', 'guide_page_open']);
    const html = staticPageAnalyticsHtml('<head></head>', 123, 'guide_page_open');
    expect(staticPageAnalyticsHtml(html, 123, 'guide_page_open')).toBe(html);
  });
});

it('приватность и инструкция используют один хедер и общий стиль хлебных крошек', () => {
  const pages = [
    [readFileSync('public/legal/privacy.html', 'utf8'), 'Приватность'],
    [guideHtml('https://percenta.ru'), 'Как сравнивать кэшбек'],
  ];
  for (const [html, label] of pages) {
    const document = new DOMParser().parseFromString(html, 'text/html');
    const header = document.querySelector('body > header.page-header');
    expect(header?.querySelector('nav')?.getAttribute('aria-label')).toBe('Хлебные крошки');
    expect(header?.querySelector('a.page-brand')?.getAttribute('href')).toBe('/');
    expect(header?.querySelector('[aria-current="page"]')?.textContent).toBe(label);
    expect(document.querySelector('link[href="/page-header.css"]')).not.toBeNull();
  }
});
