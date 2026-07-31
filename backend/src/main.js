require('dotenv').config();
require('reflect-metadata');
const { NestFactory } = require('@nestjs/core');
const { AppModule } = require('./app.module');

function parseCorsOrigins() {
  const raw = process.env.CORS_ORIGINS;
  if (!raw || !String(raw).trim()) return true;
  return String(raw)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: parseCorsOrigins() });
  app.setGlobalPrefix('api');

  const port = Number(process.env.PORT) || 3001;
  try {
    await app.listen(port, '0.0.0.0');
  } catch (error) {
    if (error && error.code === 'EADDRINUSE') {
      // eslint-disable-next-line no-console
      console.error(
        `Port ${port} is already in use. Stop the other process or set PORT=3002.`
      );
      process.exit(1);
    }
    throw error;
  }
  // eslint-disable-next-line no-console
  console.log(`HisaabAI UBL API running on http://0.0.0.0:${port}/api`);
}

bootstrap().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('Failed to start HisaabAI UBL API:', error);
  process.exit(1);
});
