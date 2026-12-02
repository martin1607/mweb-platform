import { INestApplication } from '@nestjs/common';
import * as client from 'prom-client';

/** Expone GET /metrics (fuera del prefijo /api) y mide cada petición HTTP. */
export function setupMetrics(app: INestApplication) {
  const registry = new client.Registry();
  client.collectDefaultMetrics({ register: registry });

  const duration = new client.Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duración de las peticiones HTTP',
    labelNames: ['method', 'route', 'status'],
    buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1, 2, 5],
    registers: [registry],
  });

  const server: any = app.getHttpAdapter().getInstance();

  server.use((req: any, res: any, next: () => void) => {
    if (req.path === '/metrics') return next();
    const end = duration.startTimer();
    res.on('finish', () => {
      const route = req.route?.path ? `${req.baseUrl ?? ''}${req.route.path}` : 'unmatched';
      end({ method: req.method, route, status: String(res.statusCode) });
    });
    next();
  });

  server.get('/metrics', async (_req: any, res: any) => {
    res.set('Content-Type', registry.contentType);
    res.end(await registry.metrics());
  });
}
