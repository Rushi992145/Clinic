import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

@Injectable()
export class TransformInterceptor<T>
  implements NestInterceptor<T, ApiResponse<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiResponse<T>> {
    return next.handle().pipe(
      map((data) => {
        if (
          data &&
          typeof data === 'object' &&
          'success' in data &&
          'data' in data
        ) {
          return data as unknown as ApiResponse<T>;
        }

        let message = 'Success';
        if (
          data &&
          typeof data === 'object' &&
          'message' in data
        ) {
          const msg = (data as Record<string, unknown>).message;
          if (typeof msg === 'string') {
            message = msg;
          }
        }

        let payload: T = data;
        if (
          data &&
          typeof data === 'object' &&
          'data' in data
        ) {
          payload = (data as Record<string, unknown>).data as T;
        }

        return {
          success: true,
          message,
          data: payload,
        };
      }),
    );
  }
}
