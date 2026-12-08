import { HttpErrorResponse } from '@angular/common/http';
import { mapHttpError, resolveMessage } from './error-mapper';
import { ApiErrorType } from './api-exception';
import { I18nService } from '../i18n/i18n.service';

const response = (status: number, error: unknown): HttpErrorResponse =>
  new HttpErrorResponse({
    error,
    status,
    statusText: String(status),
    url: 'https://qurb/api/v1/x',
  });

describe('mapHttpError', () => {
  it('keeps the server Arabic text and the error code from a real 401', () => {
    const mapped = mapHttpError(
      response(401, {
        message: 'الإيميل أو كلمة المرور غير صحيحة.',
        error_code: 'INVALID_CREDENTIALS',
      }),
    );

    expect(mapped.message).toBe('الإيميل أو كلمة المرور غير صحيحة.');
    expect(mapped.errorCode).toBe('INVALID_CREDENTIALS');
    expect(mapped.type).toBe(ApiErrorType.unauthorized);
    expect(mapped.statusCode).toBe(401);
  });

  it('carries the per-field 422 errors so the fields can show them', () => {
    const mapped = mapHttpError(
      response(422, {
        message: 'خطأ في البيانات',
        error_code: 'VALIDATION_ERROR',
        errors: { email: ['حقل البريد الإلكتروني مطلوب.'] },
      }),
    );

    expect(mapped.type).toBe(ApiErrorType.validation);
    expect(mapped.errorForField('email')).toBe('حقل البريد الإلكتروني مطلوب.');
  });

  it('falls back to a locale key when the server said nothing, and does NOT treat 403 as an expired session', () => {
    expect(mapHttpError(response(422, {})).message).toBe('common.validation_error');
    expect(mapHttpError(response(403, {})).type).toBe(ApiErrorType.forbidden);
    expect(mapHttpError(response(0, {})).type).toBe(ApiErrorType.network);
    expect(mapHttpError(response(503, {})).type).toBe(ApiErrorType.server);
  });
});

describe('resolveMessage', () => {
  const i18n = new I18nService();

  it('translates a key the dictionary owns', () => {
    expect(resolveMessage('common.no_internet', i18n)).toBe('لا يوجد اتصال بالإنترنت');
  });

  it('passes server-written text through untouched', () => {
    expect(resolveMessage('الكود ده اتستخدم قبل كده', i18n)).toBe('الكود ده اتستخدم قبل كده');
  });

  it('never prints the infrastructure word even when the backend wrote it', () => {
    expect(resolveMessage('السيرفر لا يستجيب', i18n)).toBe('النظام لا يستجيب');
    expect(resolveMessage('Server is down', i18n)).toBe('Service is down');
  });

  it('follows the active language', () => {
    i18n.setLang('en');
    expect(resolveMessage('common.no_internet', i18n)).toBe('No internet connection');
    i18n.setLang('ar');
  });
});
