import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, Optional } from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';
import { NzModalRef } from 'ng-zorro-antd/modal';
import { AccessibilityService } from '@trungk18/core/services/accessibility.service';

@Component({
  selector: 'shortcuts-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [A11yModule],
  template: `
    <div class="shortcuts-shell" cdkTrapFocus [cdkTrapFocusAutoCapture]="true">
      <div class="shortcuts-header">
        <h2 class="text-lg font-semibold m-0">Keyboard Shortcuts</h2>
        <button
          type="button"
          class="shortcuts-close"
          aria-label="Close keyboard shortcuts"
          (click)="close()">
          ×
        </button>
      </div>

      <div class="shortcuts-grid">
        @for (group of groups; track group.title) {
          <section>
            <h3 class="text-xs uppercase font-semibold tracking-wider text-textMedium mb-2">
              {{ group.title }}
            </h3>
            <dl class="space-y-2 m-0">
              @for (row of group.rows; track row.keys) {
                <div class="flex items-center justify-between gap-3 py-1">
                  <dt class="text-sm text-textDark m-0">{{ row.label }}</dt>
                  <dd class="m-0">
                    <kbd class="kbd-pill">{{ row.keys }}</kbd>
                  </dd>
                </div>
              }
            </dl>
          </section>
        }
      </div>
    </div>
  `,
  styles: [
    `
      .shortcuts-shell {
        padding: 20px 24px 24px;
        background: var(--surface-card, #ffffff);
        color: var(--text-primary, #172b4d);
        border-radius: 8px;
      }

      .shortcuts-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding-bottom: 14px;
        margin-bottom: 16px;
        border-bottom: 1px solid var(--border-subtle, #dfe1e6);
      }

      .shortcuts-close {
        min-width: 40px;
        min-height: 40px;
        border: 0;
        background: transparent;
        font-size: 22px;
        line-height: 1;
        border-radius: 6px;
        cursor: pointer;
        color: var(--text-secondary, #42526e);
      }

      .shortcuts-close:hover {
        background: var(--surface-hover, #ebecf0);
      }

      .shortcuts-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 20px;
      }

      .kbd-pill {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 12px;
        font-weight: 600;
        padding: 3px 8px;
        border-radius: 4px;
        border: 1px solid var(--border-subtle, #dfe1e6);
        background: var(--surface-subtle, #f4f5f7);
        color: var(--text-primary, #172b4d);
      }
    `
  ]
})
export class ShortcutsModalComponent implements AfterViewInit {
  readonly groups = [
    {
      title: 'Global Navigation',
      rows: [
        { keys: 'Cmd/Ctrl + K', label: 'Open Command Palette' },
        { keys: 'C', label: 'Create new issue' },
        { keys: '/', label: 'Focus search / filter' },
        { keys: '?', label: 'Show this cheat-sheet' },
        { keys: 'Esc', label: 'Close modal or clear selection' }
      ]
    },
    {
      title: 'Board & Issue Cards',
      rows: [
        { keys: 'J / K', label: 'Move focus next / previous card' },
        { keys: 'Enter', label: 'Open focused issue' },
        { keys: 'E', label: 'Edit focused issue title' },
        { keys: 'M', label: 'Open Move to… menu' },
        { keys: 'A', label: 'Toggle Assign to me' },
        { keys: '1 – 4', label: 'Set priority (Highest → Low)' }
      ]
    },
    {
      title: 'Drag & History',
      rows: [
        { keys: 'Space', label: 'Grab / Drop focused card' },
        { keys: 'Arrow keys', label: 'Move grabbed card' },
        { keys: 'Cmd/Ctrl + Z', label: 'Undo last board action' },
        { keys: 'Cmd/Ctrl + Shift + Z', label: 'Redo action' }
      ]
    }
  ];

  constructor(
    private _modalRef: NzModalRef,
    @Optional() private _el?: ElementRef<HTMLElement>,
    @Optional() private _a11y?: AccessibilityService
  ) {}

  ngAfterViewInit(): void {
    queueMicrotask(() => {
      this._a11y?.labelModalContainer(this._el?.nativeElement, 'Keyboard shortcuts');
    });
  }

  close(): void {
    this._modalRef.close();
  }
}
