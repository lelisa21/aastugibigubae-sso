import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import apiRouter from './routes/api';

const app = express();
const port = Number(process.env.PORT || 4000);
const apiBasePath = process.env.API_BASE_PATH || '/api/v1';

app.use(helmet());

const corsOrigin = process.env.CORS_ORIGIN || '*';
app.use(cors({ origin: corsOrigin === '*' ? '*' : corsOrigin.split(',').map((item) => item.trim()).filter(Boolean) }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

app.get('/', (_req, res) =>
  res.json({ success: true, service: 'gibigubae-sso-api', status: 'ok' })
);
app.use(apiBasePath, apiRouter);
app.use((_req, res) => res.status(404).json({ success: false, message: 'Endpoint not found.' }));
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(error);
  res.status(500).json({ success: false, message: 'Internal server error.' });
});

app.listen(port, () => console.log(`Gibigubae SSO API listening on port ${port} (${apiBasePath})`));
