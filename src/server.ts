import express, { Application } from 'express';
import cors from 'cors';
import { initialize } from './_helpers/db';
import { router as usersRouter } from './users/users.controller';
import { errorHandler } from './_middleware/errorHandler';

const app: Application = express();

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cors());

// API routes
app.use('/users', usersRouter);

// Global error handler (must be last)
app.use(errorHandler);

// Start server after DB initializes
initialize()
  .then(() => {
    app.listen(4000, () => {
      console.log('✅ Server running on http://localhost:4000');
    });
  })
  .catch((err: Error) => {
    console.error('❌ DB init failed:', err.message);
    process.exit(1);
  });