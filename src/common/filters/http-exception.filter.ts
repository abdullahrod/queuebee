import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

const statusToErrorCode: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: 'VALIDATION_ERROR',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.CONFLICT]: 'CONFLICT',
};

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const path = request.url;
    const timestamp = new Date().toISOString();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Something went wrong. Please try again in a moment.';
    let errorCode = 'INTERNAL_ERROR';
    let details: unknown = undefined;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      errorCode = statusToErrorCode[statusCode] ?? `HTTP_${statusCode}`;
      const res = exception.getResponse();
      if (typeof res === 'object' && res !== null && 'message' in res) {
        const msg = (res as { message?: string | string[] }).message;
        const next = Array.isArray(msg) ? msg[0] : msg;
        message = typeof next === 'string' ? next : message;
      }
      if (typeof res === 'object' && res !== null && 'errorCode' in res) {
        errorCode = (res as { errorCode?: string }).errorCode ?? errorCode;
      }
      if (typeof res === 'object' && res !== null && 'details' in res) {
        details = (res as { details?: unknown }).details;
      }
    } else if (exception instanceof Error) {
      if (process.env.NODE_ENV !== 'production') {
        message = exception.message;
      }
      this.logger.error(exception.message, exception.stack);
    }

    const payload = {
      success: false,
      error: {
        statusCode,
        message,
        errorCode,
        ...(details !== undefined && { details }),
      },
      meta: {
        timestamp,
        path,
      },
    };

    response.status(statusCode).json(payload);
  }
}
