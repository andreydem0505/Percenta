import { analyticsConfig, type AnalyticsConfig } from '../model/config';

interface MetrikaSdk {
  reachGoal: (goal: string) => void;
}

export interface AnalyticsController {
  available: boolean;
  setEnabled: (enabled: boolean) => Promise<void>;
  reachGoal: (goal: string) => void;
}

declare global {
  interface Window {
    ym?: ((...args: unknown[]) => void) & {
      a?: unknown[][];
      l?: number;
    };
  }
}

async function loadMetrika(counterId: number): Promise<MetrikaSdk> {
  if (!window.ym) {
    const queue = ((...args: unknown[]) => {
      queue.a ??= [];
      queue.a.push(args);
    }) as NonNullable<Window['ym']>;
    queue.l = Date.now();
    queue.a = [];
    window.ym = queue;
  }
  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-percenta-metrika]');
    if (existing) {
      if (existing.dataset.loaded === 'true') resolve();
      else {
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error('Metrika blocked')), {
          once: true,
        });
      }
      return;
    }
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://mc.yandex.ru/metrika/tag.js';
    script.dataset.percentaMetrika = 'true';
    script.addEventListener(
      'load',
      () => {
        script.dataset.loaded = 'true';
        resolve();
      },
      { once: true },
    );
    script.addEventListener('error', () => reject(new Error('Metrika blocked')), {
      once: true,
    });
    document.head.appendChild(script);
  });
  const ym = window.ym;
  if (!ym) throw new Error('Metrika unavailable');
  ym(counterId, 'init', {
    clickmap: false,
    ecommerce: false,
    webvisor: false,
    trackLinks: true,
    accurateTrackBounce: true,
  });
  return { reachGoal: (goal) => ym(counterId, 'reachGoal', goal) };
}

export function createAnalyticsController(
  config: AnalyticsConfig | null,
  load = loadMetrika,
): AnalyticsController {
  let allowed = false;
  let pending: Promise<MetrikaSdk | undefined> | undefined;
  let active: MetrikaSdk | undefined;
  const queuedGoals: string[] = [];

  async function initialize() {
    if (!allowed || !config || config.canCollect === false) return undefined;
    const sdk = await load(config.counterId);
    if (!allowed) return undefined;
    active = sdk;
    sdk.reachGoal('main_page_open');
    while (queuedGoals.length) sdk.reachGoal(queuedGoals.shift()!);
    return sdk;
  }

  return {
    available: config !== null,
    async setEnabled(enabled) {
      allowed = enabled;
      if (!config || !enabled) return;
      if (active) return;
      pending ??= initialize()
        .catch(() => undefined)
        .finally(() => {
          pending = undefined;
        });
      await pending;
    },
    reachGoal(goal) {
      if (!config || !allowed) return;
      if (active) active.reachGoal(goal);
      else queuedGoals.push(goal);
    },
  };
}

export const browserAnalytics = createAnalyticsController(
  analyticsConfig(import.meta.env, window.location),
);
