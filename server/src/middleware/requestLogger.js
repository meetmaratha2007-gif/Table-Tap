/**
 * Minimal structured request logger
 * Logs ONLY method, path (no query params), status code, and duration_ms.
 * Never logs bodies, query parameters, or authorization headers.
 */
export const requestLogger = (req, res, next) => {
  const start = process.hrtime.bigint()
  res.on('finish', () => {
    const end = process.hrtime.bigint()
    const durationMs = (Number(end - start) / 1e6).toFixed(1)
    const cleanPath = (req.originalUrl || req.url || '').split('?')[0]
    console.log(`[HTTP] ${req.method} ${cleanPath} ${res.statusCode} ${durationMs}ms`)
  })
  next()
}
