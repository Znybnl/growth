function roundMetric(value) {
  return value == null || !Number.isFinite(Number(value))
    ? null
    : Math.round(Number(value) * 100) / 100;
}

export function getLcpBreakdown(audits = {}) {
  const metric = audits.metrics?.details?.items?.[0] ?? {};
  const totalLcpMs = roundMetric(audits["largest-contentful-paint"]?.numericValue);
  const timeToFirstByteMs = roundMetric(metric.timeToFirstByte);
  const resourceLoadDelayMs = roundMetric(metric.lcpLoadDelay);
  const resourceLoadDurationMs = roundMetric(metric.lcpLoadDuration);
  const elementRenderDelay = totalLcpMs == null || timeToFirstByteMs == null
    ? null
    : totalLcpMs - timeToFirstByteMs - (resourceLoadDelayMs ?? 0) - (resourceLoadDurationMs ?? 0);

  return {
    timeToFirstByteMs,
    resourceLoadDelayMs,
    resourceLoadDurationMs,
    elementRenderDelayMs: elementRenderDelay == null || elementRenderDelay < 0
      ? null
      : roundMetric(elementRenderDelay),
  };
}
