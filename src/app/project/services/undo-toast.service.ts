import { Injectable, NgZone } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface UndoToastMessage {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'info' | 'success' | 'warning' | 'danger';
}

@Injectable({
  providedIn: 'root'
})
export class UndoToastService {
  private readonly _toast$ = new BehaviorSubject<UndoToastMessage | null>(null);
  readonly toast$ = this._toast$.asObservable();

  private _counter = 0;
  private _timer: ReturnType<typeof setTimeout> | null = null;
  private _durationMs = 6500;
  private _paused = false;

  constructor(private _zone: NgZone) {}

  show(
    message: string,
    options?: {
      actionLabel?: string;
      onAction?: () => void;
      durationMs?: number;
      tone?: 'info' | 'success' | 'warning' | 'danger';
    }
  ): void {
    this._clearTimer();
    const id = ++this._counter;
    this._durationMs = options?.durationMs ?? 6500;
    this._paused = false;

    this._zone.run(() => {
      this._toast$.next({
        id,
        message,
        actionLabel: options?.actionLabel,
        onAction: options?.onAction,
        tone: options?.tone ?? 'info'
      });
    });

    this._startTimer(id);
  }

  triggerAction(): void {
    const current = this._toast$.getValue();
    if (!current?.onAction) {
      return;
    }
    const handler = current.onAction;
    this.dismiss();
    handler();
  }

  pause(): void {
    this._paused = true;
    this._clearTimer();
  }

  resume(): void {
    const current = this._toast$.getValue();
    if (!current || !this._paused) {
      return;
    }
    this._paused = false;
    this._startTimer(current.id, 3000);
  }

  dismiss(): void {
    this._clearTimer();
    this._zone.run(() => {
      this._toast$.next(null);
    });
  }

  private _startTimer(toastId: number, durationMs = this._durationMs): void {
    this._clearTimer();
    this._timer = setTimeout(() => {
      const current = this._toast$.getValue();
      if (current && current.id === toastId) {
        this.dismiss();
      }
    }, durationMs);
  }

  private _clearTimer(): void {
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
  }
}
