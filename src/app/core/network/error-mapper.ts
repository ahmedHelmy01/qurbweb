import { HttpErrorResponse } from '@angular/common/http';
import type { ApiResult } from './api-result';
import { ApiErrorType, ApiException } from './api-exception';
import { I18nService } from '../i18n/i18n.service';
import { LocaleKeys } from '../i18n/locale-keys';
import type { LocaleKey } from '../i18n/locale-keys';
import { ar } from '../i18n/dictionary.ar';

type Body = {
  message?: unknown;
  error_code?: unknown;
  errors?: Record<string, string[]>;
};

/** Status → the same locale key the Flutter client resolves for that code. */
const statusKey = (status: number): string => {
  switch (status) {
    case 0:
      return LocaleKeys.common.noInternet;
    case 401:
      return LocaleKeys.common.unauthorized;
    case 403:
      return LocaleKeys.common.forbidden;
    case 404:
      return LocaleKeys.common.notFoundRequested;
    case 408:
      return LocaleKeys.common.timeoutServer;
    case 409:
      return LocaleKeys.common.conflict;
    case 422:
      return LocaleKeys.common.validationError;
    case 429:
      return LocaleKeys.common.rateLimitExceeded;
    default:
      return status >= 500
        ? LocaleKeys.common.serverErrorTryLater
        : LocaleKeys.common.unexpectedError;
  }
};

const typeForStatus = (status: number): ApiErrorType => {
  if (status === 0) return ApiErrorType.network;
  if (status === 408) return ApiErrorType.timeout;
  if (status >= 500) return ApiErrorType.server;
  switch (status) {
    case 401:
      return ApiErrorType.unauthorized;
    case 403:
      return ApiErrorType.forbidden;
    case 404:
      return ApiErrorType.notFound;
    case 422:
      return ApiErrorType.validation;
    case 429:
      return ApiErrorType.rateLimited;
    default:
      return ApiErrorType.unknown;
  }
};

export function mapHttpError(response: HttpErrorResponse): ApiException {
  const body = (response.error ?? {}) as Body;
  const serverMessage = typeof body.message === 'string' ? body.message.trim() : '';
  return new ApiException({
    // Server text wins; otherwise a locale key so `resolveMessage` can translate.
    message: serverMessage || statusKey(response.status),
    type: typeForStatus(response.status),
    statusCode: response.status || null,
    fieldErrors: body.errors ?? null,
    errorCode: typeof body.error_code === 'string' ? body.error_code : null,
  });
}

/**
 * Server-sent text passes through untouched; a `group.key` string that exists
 * in the dictionary is translated. Same contract as `resolveUserMessage` in Dart.
 */
const isLocaleKey = (value: string): value is LocaleKey =>
  Object.prototype.hasOwnProperty.call(ar, value);

/**
 * A customer never needs to read «السيرفر»: backend text that names the
 * infrastructure is rewritten before it reaches the screen. The client's own
 * copy is already server-free — this is the guard for text the backend writes.
 */
const serverWord = /السيرفر|السرفر|سيرفر|سرفر|الخادم|خادم|\bserver\b/gi;

const neutralize = (text: string): string =>
  text.replace(serverWord, (match) => {
    if (/^[a-z]/i.test(match)) {
      return match[0] === match[0].toUpperCase() ? 'Service' : 'service';
    }
    return 'النظام';
  });

export function resolveMessage(message: string, i18n: I18nService): string {
  return isLocaleKey(message) ? i18n.t(message) : neutralize(message);
}

/** The single reason a batch of reads failed: the first read that did not answer. */
export function failureReason(result: ApiResult<unknown>, i18n: I18nService): string | null {
  return result.ok ? null : resolveMessage(result.error.message, i18n);
}

/** One line per field: the first message the Laravel validator sent for that field. */
export function firstFieldMessages(
  errors: Record<string, string[]> | null,
): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const [field, messages] of Object.entries(errors ?? {})) {
    if (messages.length > 0) fields[field] = messages[0];
  }
  return fields;
}
