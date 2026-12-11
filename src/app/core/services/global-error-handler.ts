import { ErrorHandler, Injectable, Injector } from '@angular/core';
import { UndoToastService } from '@trungk18/project/services/undo-toast.service';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  constructor(private _injector: Injector) {}

  handleError(error: unknown): void {
    console.error('[AppError]', error);

    const message = error instanceof Error ? error.message : String(error || 'Unknown error');
    const stack = error instanceof Error ? error.stack || '' : '';
    const debugPayload = JSON.stringify(
      {
        message,
        stack: stack.slice(0, 1200),
        url: typeof window !== 'undefined' ? window.location.href : '',
        timestamp: new Date().toISOString()
      },
      null,
      2
    );

    try {
      const toast = this._injector.get(UndoToastService);
      toast.show('Something went wrong. Workspace state was preserved.', {
        actionLabel: 'Copy debug info',
        tone: 'danger',
        durationMs: 8000,
        onAction: () => {
          if (typeof navigator !== 'undefined' && navigator.clipboard) {
            void navigator.clipboard.writeText(debugPayload);
          }
        }
      });
    } catch {
      // Injector unavailable during bootstrap failure
    }
  }
}
