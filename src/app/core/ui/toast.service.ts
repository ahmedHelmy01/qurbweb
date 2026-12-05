import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  message: string;
  kind: 'success' | 'error' | 'info';
  durationMs: number;
}

/**
 * Lightweight in-app toast / snack-bar service.
 *
 * Usage:
 *   inject(ToastService).success('تم حفظ البيانات بنجاح');
 *
 * Wire the outlet once at the app root:
 *   <q-toast-outlet />
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private _counter = 0;
  readonly toasts = signal<Toast[]>([]);

  success(message: string, durationMs = 4000): void {
    this.push({ message, kind: 'success', durationMs });
  }

  error(message: string, durationMs = 5000): void {
    this.push({ message, kind: 'error', durationMs });
  }

  info(message: string, durationMs = 4000): void {
    this.push({ message, kind: 'info', durationMs });
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private push(opts: Omit<Toast, 'id'>): void {
    const id = ++this._counter;
    this.toasts.update((list) => [...list, { ...opts, id }]);
    setTimeout(() => this.dismiss(id), opts.durationMs);
  }
}
