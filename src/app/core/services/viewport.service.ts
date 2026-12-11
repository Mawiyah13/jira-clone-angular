import { Injectable } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { map, shareReplay } from 'rxjs/operators';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ViewportService {
  readonly isPhone$: Observable<boolean>;
  readonly isTablet$: Observable<boolean>;
  readonly isBelowMd$: Observable<boolean>;
  readonly isDesktop$: Observable<boolean>;

  constructor(private _breakpointObserver: BreakpointObserver) {
    this.isPhone$ = this._breakpointObserver
      .observe('(max-width: 639.98px)')
      .pipe(
        map((result) => result.matches),
        shareReplay({ bufferSize: 1, refCount: true })
      );

    this.isBelowMd$ = this._breakpointObserver
      .observe('(max-width: 767.98px)')
      .pipe(
        map((result) => result.matches),
        shareReplay({ bufferSize: 1, refCount: true })
      );

    this.isTablet$ = this._breakpointObserver
      .observe('(min-width: 640px) and (max-width: 1023.98px)')
      .pipe(
        map((result) => result.matches),
        shareReplay({ bufferSize: 1, refCount: true })
      );

    this.isDesktop$ = this._breakpointObserver
      .observe('(min-width: 1024px)')
      .pipe(
        map((result) => result.matches),
        shareReplay({ bufferSize: 1, refCount: true })
      );
  }

  get isPhone(): boolean {
    return typeof window !== 'undefined' && window.innerWidth < 640;
  }

  get isBelowMd(): boolean {
    return typeof window !== 'undefined' && window.innerWidth < 768;
  }

  get isDesktop(): boolean {
    return typeof window !== 'undefined' && window.innerWidth >= 1024;
  }
}
