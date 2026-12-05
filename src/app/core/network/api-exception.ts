export enum ApiErrorType {
  network = 'network',
  timeout = 'timeout',
  unauthorized = 'unauthorized',
  forbidden = 'forbidden',
  notFound = 'notFound',
  validation = 'validation',
  rateLimited = 'rateLimited',
  server = 'server',
  unknown = 'unknown',
}

export interface ApiFieldErrors {
  [field: string]: string[];
}

/**
 * Mirrors `ApiException` in the Flutter client. `message` is whatever the
 * server sent (already Arabic) or, when the server said nothing, a locale key
 * like `common.unauthorized` — `resolveMessage` tells the two apart.
 */
export class ApiException extends Error {
  readonly type: ApiErrorType;
  readonly statusCode: number | null;
  readonly fieldErrors: ApiFieldErrors | null;
  readonly errorCode: string | null;

  constructor(options: {
    message: string;
    type?: ApiErrorType;
    statusCode?: number | null;
    fieldErrors?: ApiFieldErrors | null;
    errorCode?: string | null;
  }) {
    super(options.message);
    this.name = 'ApiException';
    this.type = options.type ?? ApiErrorType.unknown;
    this.statusCode = options.statusCode ?? null;
    this.fieldErrors = options.fieldErrors ?? null;
    this.errorCode = options.errorCode ?? null;
  }

  /** Server-side field errors keyed by form control name. */
  errorForField(field: string): string | null {
    const messages = this.fieldErrors?.[field];
    return messages && messages.length > 0 ? messages[0] : null;
  }
}
