import { ApiException } from './api-exception';

export type ApiResult<T> =
  { readonly ok: true; readonly data: T } | { readonly ok: false; readonly error: ApiException };

export const apiSuccess = <T>(data: T): ApiResult<T> => ({ ok: true, data });

export const apiFailure = (error: ApiException): ApiResult<never> => ({ ok: false, error });

/** Dart parity: `result.when(success: …, failure: …)`. */
export function whenResult<T, R>(
  result: ApiResult<T>,
  handlers: { success: (data: T) => R; failure: (error: ApiException) => R },
): R {
  return result.ok ? handlers.success(result.data) : handlers.failure(result.error);
}
