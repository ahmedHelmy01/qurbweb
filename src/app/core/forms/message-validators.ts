import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { isSafeEmail, isSuspicious } from '../security/sanitizer';

/**
 * Validators that carry their own user-facing text, the way the Dart
 * `validator: (v) => LocaleKeys….tr()` callbacks do. They always fail under the
 * same key so `q-field` can print the first error value it finds.
 */
const MESSAGE = 'message';

const failWith = (message: string): ValidationErrors => ({ [MESSAGE]: message });

const isEmpty = (value: unknown): boolean =>
  value === null || value === undefined || String(value).trim() === '';

export function requiredWith(message: string): ValidatorFn {
  return (control: AbstractControl) => (isEmpty(control.value) ? failWith(message) : null);
}

/** Fails on empty *and* short input — mirrors the Dart name validator. */
export function minLengthRequiredWith(length: number, message: string): ValidatorFn {
  return (control: AbstractControl) =>
    String(control.value ?? '').trim().length < length ? failWith(message) : null;
}

/** Only checks length once something was typed; `requiredWith` owns the empty case. */
export function minLengthWith(length: number, message: string): ValidatorFn {
  return (control: AbstractControl) => {
    if (isEmpty(control.value)) return null;
    return String(control.value).length < length ? failWith(message) : null;
  };
}

/**
 * Strict email — local@domain.tld with no spaces, quotes or header-injection
 * bytes. The Dart rule was exactly `contains('@')`; this is its hardened form
 * and still accepts every address the old one did in practice.
 */
export function emailWith(message: string): ValidatorFn {
  return (control: AbstractControl) => {
    if (isEmpty(control.value)) return null;
    return isSafeEmail(String(control.value)) ? null : failWith(message);
  };
}

/** Legacy name — accepts the same addresses `emailWith` does. */
export function containsAtWith(message: string): ValidatorFn {
  return emailWith(message);
}

export function mustMatch(readValue: () => string, message: string): ValidatorFn {
  return (control: AbstractControl) => (control.value === readValue() ? null : failWith(message));
}

/** Rejects script tags, event handlers and `javascript:` payloads at the form. */
export function noInjectionWith(message: string): ValidatorFn {
  return (control: AbstractControl) => {
    if (isEmpty(control.value)) return null;
    return isSuspicious(String(control.value)) ? failWith(message) : null;
  };
}

/** Whitelist pattern for codes, timezones and ids (`Africa/Cairo`, `CO-8H…`). */
export function patternWith(pattern: RegExp, message: string): ValidatorFn {
  return (control: AbstractControl) => {
    const value = String(control.value ?? '').trim();
    if (value === '') return null;
    return pattern.test(value) ? null : failWith(message);
  };
}

/** Trim + lowercase before submit, like `_emailCtrl.text.trim().toLowerCase()`. */
export const normalizeEmail = (value: string): string => value.trim().toLowerCase();
