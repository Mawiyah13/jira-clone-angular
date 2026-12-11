import { Injectable } from '@angular/core';
import { LiveAnnouncer } from '@angular/cdk/a11y';

@Injectable({
  providedIn: 'root'
})
export class AccessibilityService {
  constructor(private _liveAnnouncer: LiveAnnouncer) {}

  announce(message: string, politeness: 'polite' | 'assertive' = 'polite'): void {
    this._liveAnnouncer.announce(message, politeness);
  }

  labelModalContainer(hostEl: HTMLElement | undefined, label: string): void {
    if (!hostEl) {
      return;
    }
    const container = hostEl.closest('nz-modal-container') || hostEl.closest('[role="dialog"]');
    if (container && !container.getAttribute('aria-label') && !container.getAttribute('aria-labelledby')) {
      container.setAttribute('aria-label', label);
    }
  }

  patchQuillA11y(rootEl: HTMLElement | undefined, editorLabel = 'Rich text editor'): void {
    if (!rootEl) {
      return;
    }
    const pickerLabels: Record<string, string> = {
      'ql-header': 'Text style',
      'ql-size': 'Font size',
      'ql-color': 'Text color',
      'ql-background': 'Background color',
      'ql-align': 'Text alignment'
    };
    const pickers = rootEl.querySelectorAll('.ql-picker');
    pickers.forEach((picker) => {
      const trigger = picker.querySelector('.ql-picker-label');
      if (trigger && !trigger.getAttribute('aria-label')) {
        const matchedClass = Array.from(picker.classList).find((c) => pickerLabels[c]);
        trigger.setAttribute('aria-label', matchedClass ? pickerLabels[matchedClass] : 'Formatting option');
      }
    });
    const editor = rootEl.querySelector('.ql-editor');
    if (editor && !editor.getAttribute('aria-label')) {
      editor.setAttribute('aria-label', editorLabel);
      editor.setAttribute('role', 'textbox');
      editor.setAttribute('aria-multiline', 'true');
    }
  }

  patchNzSelectA11y(rootEl: HTMLElement | undefined, label: string): void {
    if (!rootEl) {
      return;
    }
    const input = rootEl.querySelector('input.ant-select-selection-search-input');
    if (input && !input.getAttribute('aria-label')) {
      input.setAttribute('aria-label', label);
    }
  }
}
