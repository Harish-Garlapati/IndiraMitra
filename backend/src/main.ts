import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule, { rawBody: true });

  const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS ?? 1);
  if (Number.isFinite(trustProxyHops) && trustProxyHops > 0) {
    app.getHttpAdapter().getInstance().set('trust proxy', trustProxyHops);
  }

  app.use(helmet());
  app.use(compression());
  app.use(cookieParser());

  const corsOrigins = (
    process.env.CORS_ORIGINS ||
    'http://localhost:3000,http://127.0.0.1:3000,http://localhost:3001,http://127.0.0.1:3001'
  )
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Request-Id',
      'X-Webhook-Signature',
      'X-Webhook-Timestamp',
    ],
  });

  app.setGlobalPrefix('api/v1');

  const swaggerEnabled =
    process.env.NODE_ENV !== 'production' || process.env.ENABLE_SWAGGER === 'true';
  if (swaggerEnabled) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('SakhiSetu API')
      .setDescription(
        'SakhiSetu SHG Digital Governance, Financial Management & Integration Platform (Independent Prototype — Demo Dataset).',
      )
      .setVersion('1.0.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }

  const port = Number(process.env.API_PORT || 4000);
  await app.listen(port);
  logger.log(`SakhiSetu API running on http://localhost:${port}/api/v1`);
  if (swaggerEnabled) {
    logger.log(`Swagger OpenAPI documentation at http://localhost:${port}/api/docs`);
  }
}

bootstrap();
