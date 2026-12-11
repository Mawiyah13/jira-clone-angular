import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { UndoToastService } from '@trungk18/project/services/undo-toast.service';

@Component({
  selector: 'undo-toast',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AsyncPipe],
  template: `
    @if (toastService.toast$ | async; as toast) {
      <div
        class="undo-toast-host"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        (mouseenter)="toastService.pause()"
        (mouseleave)="toastService.resume()"
        (focusin)="toastService.pause()"
        (focusout)="toastService.resume()">
        <span class="undo-toast-msg">{{ toast.message }}</span>
        @if (toast.actionLabel && toast.onAction) {
          <button
            type="button"
            class="undo-toast-action"
            (click)="toastService.triggerAction()">
            {{ toast.actionLabel }}
          </button>
        }
        <button
          type="button"
          class="undo-toast-close"
          aria-label="Dismiss notification"
          (click)="toastService.dismiss()">
          ×
        </button>
      </div>
    }
  `,
  styles: [
    `
      .undo-toast-host {
        position: fixed;
        left: 50%;
        bottom: calc(16px + env(safe-area-inset-bottom, 0px));
        transform: translateX(-50%);
        z-index: 1200;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        max-width: min(92vw, 460px);
        padding: 10px 14px;
        border-radius: 8px;
        background: #172b4d;
        color: #ffffff;
        box-shadow: 0 10px 28px rgba(9, 30, 66, 0.35);
        font-size: 13px;
        line-height: 1.4;
      }

      .undo-toast-msg {
        flex: 1 1 auto;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .undo-toast-action {
        flex-shrink: 0;
        background: #4c9aff;
        color: #091e42;
        font-weight: 700;
        border: 0;
        border-radius: 4px;
        padding: 6px 10px;
        min-height: 32px;
        cursor: pointer;
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.03em;
      }

      .undo-toast-action:hover {
        background: #b3d4ff;
      }

      .undo-toast-close {
        flex-shrink: 0;
        min-width: 32px;
        min-height: 32px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: 0;
        background: transparent;
        color: rgba(255, 255, 255, 0.78);
        font-size: 18px;
        line-height: 1;
        cursor: pointer;
        border-radius: 4px;
      }

      .undo-toast-close:hover {
        background: rgba(255, 255, 255, 0.14);
        color: #ffffff;
      }
    `
  ]
})
export class UndoToastComponent {
  toastService = inject(UndoToastService);
}
