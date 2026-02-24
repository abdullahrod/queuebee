import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  app.use(helmet());

  const corsOrigins = configService.get<string>('CORS_ORIGINS', '*');
  const originList = corsOrigins === '*' ? true : corsOrigins.split(',').map((o) => o.trim()).filter(Boolean);
  app.enableCors({
    origin: originList,
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization'],
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
  });

  const apiPrefix = 'api/v1';
  app.setGlobalPrefix(apiPrefix, { exclude: ['docs', 'docs-json'] });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new TransformInterceptor(), new LoggingInterceptor());

  const swaggerTitle = configService.get<string>('SWAGGER_TITLE', 'Queuebee API');
  const swaggerDesc = configService.get<string>(
    'SWAGGER_DESC',
    'Appointment reservation system REST API for Next.js and Flutter. Use the token from login/signup in the Authorize button.',
  );
  const swaggerVersion = configService.get<string>('SWAGGER_VERSION', '1.0');

  const config = new DocumentBuilder()
    .setTitle(swaggerTitle)
    .setDescription(swaggerDesc)
    .setVersion(swaggerVersion)
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', in: 'header', name: 'Authorization' },
      'JWT-auth',
    )
    .addTag('auth', 'Authentication (signup, login)')
    .addTag('users', 'Current user (me)')
    .addTag('services', 'Services catalog')
    .addTag('locations', 'Locations')
    .addTag('availability', 'Available time slots')
    .addTag('appointments', 'User appointments')
    .addTag('admin', 'Admin operations')
    .build();
  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('docs', app, document, {
    jsonDocumentUrl: 'docs-json',
  });

  const port = configService.get<number>('PORT', 3000);
  await app.listen(port);

  const base = `http://localhost:${port}/${apiPrefix}`;
  console.log(`Application is running on: ${base}`);
  console.log(`Swagger UI: http://localhost:${port}/docs`);
  console.log(`OpenAPI JSON: http://localhost:${port}/docs-json`);
}
bootstrap();
