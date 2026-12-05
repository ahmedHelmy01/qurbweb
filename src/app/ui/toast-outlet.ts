import {
  ChangeDetectionStrategy,
  Component,
  inject,
} from '@angular/core';
import { ToastService } from '../core/ui/toast.service';

/**
 * Global toast outlet — place once inside <app-root> (or the top-level
 * component) so toasts float above all other content.
 *
 * Example placement inside app.ts template:
 *   <router-outlet />
 *   <q-toast-outlet />
 */
@Component({
  selector: 'q-toast-outlet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toast-stack" aria-live="polite">
      @for (toast of toastSvc.toasts(); track toast.id) {
        <div
          class="toast"
          [class]="'toast--' + toast.kind"
          role="status"
          (click)="toastSvc.dismiss(toast.id)"
        >
          <span class="toast__icon">
            {{ toast.kind === 'success' ? '✅' : toast.kind === 'error' ? '❌' : 'ℹ️' }}
          </span>
          <span class="toast__msg">{{ toast.message }}</span>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .toast-stack {
        position: fixed;
        inset-block-end: 24px;
        inset-inline-start: 50%;
        transform: translateX(-50%);
        display: flex;
        flex-direction: column;
        gap: 10px;
        z-index: 9999;
        pointer-events: none;
        min-inline-size: 280px;
        max-inline-size: min(90vw, 480px);
      }

      .toast {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 12px 18px;
        border-radius: 14px;
        font-size: 14px;
        font-weight: 600;
        color: #fff;
        pointer-events: auto;
        cursor: pointer;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.18);
        animation: toast-in 0.3s ease;
      }

      @keyframes toast-in {
        from {
          opacity: 0;
          transform: translateY(16px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      .toast--success { background: #1a9e6b; }
      .toast--error   { background: #d94040; }
      .toast--info    { background: #2b6cb0; }

      .toast__icon { font-size: 16px; flex-shrink: 0; }
      .toast__msg  { flex: 1; }
    `,
  ],
})
export class QToastOutlet {
  protected readonly toastSvc = inject(ToastService);
}
