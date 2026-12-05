import { Observable, catchError, firstValueFrom, throwError } from 'rxjs';
import { LocaleKey } from '../i18n/locale-keys';
import { ApiResult, apiFailure, apiSuccess } from './api-result';
import { ApiException, ApiErrorType } from './api-exception';
import { mapHttpError } from './error-mapper';

/**
 * The one funnel every repository call goes through: `HttpErrorResponse` →
 * `ApiException`, then the locale fallback for the error the client shows. Both
 * `parent_repository.dart` and `child_repository.dart` repeat this in Dart; the
 * web keeps it in one place so a new flavor gets it for free.
 */
export async function callApi<T>(
  source: Observable<unknown>,
  parse: (payload: unknown) => T,
  fallback: LocaleKey,
): Promise<ApiResult<T>> {
  try {
    const payload = await firstValueFrom(
      source.pipe(
        catchError((error: Parameters<typeof mapHttpError>[0]) =>
          throwError(() => mapHttpError(error)),
        ),
      ),
    );
    return apiSuccess(parse(payload));
  } catch (error) {
    return apiFailure(
      error instanceof ApiException
        ? error
        : new ApiException({ message: fallback, type: ApiErrorType.unknown }),
    );
  }
}
