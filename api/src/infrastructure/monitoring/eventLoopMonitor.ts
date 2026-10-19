import { monitorEventLoopDelay, IntervalHistogram } from 'perf_hooks'
import { logger } from '../../config/logger'

let histogram: IntervalHistogram | null = null

export function iniciarMonitoreoEventLoop(): void {
  if (histogram) return
  try {
    histogram = monitorEventLoopDelay({ resolution: 20 })
    histogram.enable()
    logger.info('[EventLoop] Monitoreo de retraso de Event Loop activado con resolución de 20ms')
  } catch (err) {
    logger.warn({ err }, '[EventLoop] No se pudo activar monitorEventLoopDelay')
  }
}

export interface EventLoopMetrics {
  minMs: number
  p50Ms: number
  p90Ms: number
  p95Ms: number
  p99Ms: number
  maxMs: number
  meanMs: number
}

const NS_TO_MS = 1e-6

export function obtenerMetricasEventLoop(): EventLoopMetrics | null {
  if (!histogram) return null
  return {
    minMs: Number((histogram.min * NS_TO_MS).toFixed(2)),
    p50Ms: Number((histogram.percentile(50) * NS_TO_MS).toFixed(2)),
    p90Ms: Number((histogram.percentile(90) * NS_TO_MS).toFixed(2)),
    p95Ms: Number((histogram.percentile(95) * NS_TO_MS).toFixed(2)),
    p99Ms: Number((histogram.percentile(99) * NS_TO_MS).toFixed(2)),
    maxMs: Number((histogram.max * NS_TO_MS).toFixed(2)),
    meanMs: Number((histogram.mean * NS_TO_MS).toFixed(2)),
  }
}

export function resetearMetricasEventLoop(): void {
  if (histogram) {
    histogram.reset()
  }
}
