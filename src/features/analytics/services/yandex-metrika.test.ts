import { describe, expect, it, vi } from 'vitest';
import { createAnalyticsController } from './yandex-metrika';

describe('Yandex Metrika controller', () => {
  it('does not load until collection is enabled', async () => {
    const load = vi.fn();
    const controller = createAnalyticsController({ counterId: 12345678 }, load);
    await controller.setEnabled(false);
    expect(load).not.toHaveBeenCalled();
  });
  it('does nothing without configuration', async () => {
    const load = vi.fn();
    const controller = createAnalyticsController(null, load);
    await controller.setEnabled(true);
    expect(controller.available).toBe(false);
    expect(load).not.toHaveBeenCalled();
  });
  it('does not load Metrika in a dev configuration', async () => {
    const load = vi.fn();
    const controller = createAnalyticsController({ counterId: 12345678, canCollect: false }, load);
    await controller.setEnabled(true);
    expect(controller.available).toBe(true);
    expect(load).not.toHaveBeenCalled();
  });
  it('initializes once and sends the main page goal without user parameters', async () => {
    const sdk = { reachGoal: vi.fn() };
    const load = vi.fn(async () => sdk);
    const controller = createAnalyticsController({ counterId: 12345678 }, load);
    await Promise.all([controller.setEnabled(true), controller.setEnabled(true)]);
    await controller.setEnabled(true);
    expect(load).toHaveBeenCalledTimes(1);
    expect(load).toHaveBeenCalledWith(12345678);
    expect(sdk.reachGoal).toHaveBeenCalledWith('main_page_open');
  });
  it('queues UI goals reached during initialization', async () => {
    let resolveLoad!: (sdk: { reachGoal: (goal: string) => void }) => void;
    const sdk = { reachGoal: vi.fn() };
    const load = vi.fn(
      () =>
        new Promise<{ reachGoal: (goal: string) => void }>((resolve) => {
          resolveLoad = resolve;
        }),
    );
    const controller = createAnalyticsController({ counterId: 12345678 }, load);
    const initializing = controller.setEnabled(true);
    controller.reachGoal('export_records');
    resolveLoad(sdk);
    await initializing;
    expect(sdk.reachGoal.mock.calls).toEqual([['main_page_open'], ['export_records']]);
  });
  it('sends all stable UI goal names without parameters', async () => {
    const sdk = { reachGoal: vi.fn() };
    const controller = createAnalyticsController({ counterId: 12345678 }, async () => sdk);
    await controller.setEnabled(true);
    const goals = [
      'screenshot_upload',
      'manual_category_add',
      'privacy_page_open',
      'export_records',
      'import_records',
      'compare_cashback_help_click',
    ];
    goals.forEach((goal) => controller.reachGoal(goal));
    expect(sdk.reachGoal.mock.calls.map(([goal]) => goal)).toEqual(['main_page_open', ...goals]);
  });
  it('contains loading failures', async () => {
    const controller = createAnalyticsController({ counterId: 12345678 }, async () => {
      throw new Error('Blocked');
    });
    await expect(controller.setEnabled(true)).resolves.toBeUndefined();
  });
});
