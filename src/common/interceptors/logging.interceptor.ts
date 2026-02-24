import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request } from 'express';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const { method, url, ip } = req;
    const now = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          this.logger.log(`${method} ${url} ${context.switchToHttp().getResponse().statusCode} ${Date.now() - now}ms`);
        },
        error: (err) => {
          this.logger.error(`${method} ${url} ${err?.statusCode ?? 500} ${Date.now() - now}ms - ${err?.message ?? err}`);
        },
      }),
    );
  }
}
