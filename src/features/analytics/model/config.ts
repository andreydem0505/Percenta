export type AnalyticsConfig = { counterId: number; canCollect?: boolean };

export function analyticsConfig(
  env: Record<string, unknown>,
  location: Pick<Location, 'hostname' | 'protocol'>,
): AnalyticsConfig | null {
  const counterId =
    typeof env.VITE_YANDEX_METRIKA_ID === 'string' ? env.VITE_YANDEX_METRIKA_ID.trim() : '';
  if (env.VITE_YANDEX_METRIKA_ENABLED !== 'true' || !/^\d+$/.test(counterId)) return null;
  return {
    counterId: Number(counterId),
    canCollect:
      !!env.PROD &&
      location.protocol === 'https:' &&
      !/^(localhost|127\..*|\[?::1\]?)$|\.localhost$/i.test(location.hostname),
  };
}
