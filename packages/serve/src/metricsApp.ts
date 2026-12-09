import express, { type Request, type Response } from 'express';
import { registry } from './metrics.ts';

export function createMetricsApp(): express.Express {
  const app = express();

  app.get('/_healthz', (_req: Request, res: Response) => {
    res.status(200).send('ok');
  });

  app.get('/metrics', async (_req: Request, res: Response) => {
    res.set('Content-Type', registry.contentType);
    res.end(await registry.metrics());
  });

  return app;
}
