import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { Response } from 'express';

const CODES: Record<number, string> = {
  400: 'VALIDATION_FAILED',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  429: 'RATE_LIMITED',
};

@Catch(HttpException)
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const status = exception.getStatus();
    const body = exception.getResponse();
    const raw = typeof body === 'string' ? { message: body } : (body as Record<string, unknown>);
    const message = Array.isArray(raw.message) ? raw.message.join('; ') : String(raw.message ?? '');
    const code = typeof raw.code === 'string' ? raw.code : (CODES[status] ?? 'ERROR');
    response.status(status).json({
      statusCode: status,
      code,
      message: message || HttpStatus[status] || 'Error',
    });
  }
}
