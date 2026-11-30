import { describe, expect, it } from 'vitest';
import { analyticsConfig } from './config';

const env = {
  PROD: true,
  VITE_YANDEX_METRIKA_ENABLED: 'true',
  VITE_YANDEX_METRIKA_ID: '12345678',
};
const location = { hostname: 'example.org', protocol: 'https:' };

describe('Analytics configuration', () => {
  it('requires an opt-in and complete public configuration', () => {
    expect(analyticsConfig(env, location)).toEqual({
      counterId: 12345678,
      canCollect: true,
    });
    for (const changes of [
      { VITE_YANDEX_METRIKA_ENABLED: 'false' },
      { VITE_YANDEX_METRIKA_ID: '' },
      { VITE_YANDEX_METRIKA_ID: 'not-a-counter' },
    ])
      expect(analyticsConfig({ ...env, ...changes }, location)).toBeNull();
  });
  it('shows configuration in development without allowing collection', () => {
    expect(analyticsConfig({ ...env, PROD: false }, location)).toEqual({
      counterId: 12345678,
      canCollect: false,
    });
  });
  it.each(['localhost', '127.0.0.1', '[::1]', 'demo.localhost'])(
    'shows configuration but does not collect on %s',
    (hostname) => {
      expect(analyticsConfig(env, { ...location, hostname })?.canCollect).toBe(false);
    },
  );
  it('does not collect on HTTP, including local network previews', () => {
    expect(analyticsConfig(env, { ...location, protocol: 'http:' })?.canCollect).toBe(false);
  });
});
