import { Injectable, NgZone } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SwUpdateService {
  private readonly _updateReady$ = new BehaviorSubject<boolean>(false);
  readonly updateReady$ = this._updateReady$.asObservable();
  private _waitingWorker: ServiceWorker | null = null;

  constructor(private _zone: NgZone) {}

  register(): void {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    const onLoad = () => {
      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => {
          if (registration.waiting) {
            this._notifyWaiting(registration.waiting);
          }
          registration.addEventListener('updatefound', () => {
            const installing = registration.installing;
            if (!installing) {
              return;
            }
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                this._notifyWaiting(installing);
              }
            });
          });
        })
        .catch(() => {
          // Registration failure should never disrupt app usage
        });

      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (refreshing) {
          return;
        }
        refreshing = true;
        window.location.reload();
      });
    };

    if (document.readyState === 'complete') {
      setTimeout(onLoad, 4000);
    } else {
      window.addEventListener('load', () => setTimeout(onLoad, 4000), { once: true });
    }
  }

  applyUpdate(): void {
    if (this._waitingWorker) {
      this._waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    } else {
      window.location.reload();
    }
  }

  dismissUpdate(): void {
    this._updateReady$.next(false);
  }

  private _notifyWaiting(worker: ServiceWorker): void {
    this._zone.run(() => {
      this._waitingWorker = worker;
      this._updateReady$.next(true);
    });
  }
}
