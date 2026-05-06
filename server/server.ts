import express from 'express';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { initDb } from './models/database.js';
import payrollRouter from './routers/payroll.js';
import employeesRouter from './routers/employees.js';
import settingsRouter from './routers/settings.js';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Initialize DB and load master data
  initDb();

  app.use(cors());
  app.use(express.json());

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/payroll', payrollRouter);
  app.use('/api/employees', employeesRouter);
  app.use('/api/settings', settingsRouter);

  // Vite integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
