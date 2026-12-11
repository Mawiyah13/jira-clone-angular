import { Injectable, OnDestroy } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { Subscription, combineLatest } from 'rxjs';
import { distinctUntilChanged, filter, skip } from 'rxjs/operators';
import { FilterQuery } from '@trungk18/project/state/filter/filter.query';
import { FilterStore } from '@trungk18/project/state/filter/filter.store';
import { BoardPrefsService } from './board-prefs.service';
import { BoardDensity, BoardSwimlane } from './local-storage-persistence.service';

@Injectable({
  providedIn: 'root'
})
export class UrlSyncService implements OnDestroy {
  private _subs = new Subscription();
  private _initialized = false;
  private _applyingFromUrl = false;
  private _openSelectedIssueCb?: (issueId: string) => void;

  constructor(
    private _router: Router,
    private _route: ActivatedRoute,
    private _filterStore: FilterStore,
    private _filterQuery: FilterQuery,
    private _prefs: BoardPrefsService
  ) {}

  init(openSelectedIssueCb?: (issueId: string) => void): void {
    this._openSelectedIssueCb = openSelectedIssueCb;
    if (this._initialized) {
      return;
    }
    this._initialized = true;

    this._applyQueryParams(this._route.snapshot.queryParams);

    this._subs.add(
      this._route.queryParams.pipe(skip(1)).subscribe((params) => {
        if (this._router.url.startsWith('/project/board')) {
          this._applyQueryParams(params);
        }
      })
    );

    this._subs.add(
      combineLatest([this._filterQuery.all$, this._prefs.swimlane$, this._prefs.density$])
        .pipe(
          skip(1),
          distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b))
        )
        .subscribe(([f, lane, density]) => {
          if (this._applyingFromUrl || !this._router.url.startsWith('/project/board')) {
            return;
          }
          const currentParams = { ...this._route.snapshot.queryParams };
          const nextParams: Record<string, string | null> = {
            selectedIssue: currentParams.selectedIssue || null,
            q: f.searchTerm ? f.searchTerm : null,
            assignees: f.userIds.length ? f.userIds.join(',') : null,
            mine: f.onlyMyIssue ? '1' : null,
            hideDone: f.ignoreResolved ? '1' : null,
            lane: lane !== 'none' ? lane : null,
            density: density !== 'comfortable' ? density : null
          };

          const hasChanged = Object.keys(nextParams).some(
            (key) => (currentParams[key] || null) !== nextParams[key]
          );
          if (!hasChanged) {
            return;
          }

          void this._navigateWithQueryParams(nextParams, true);
        })
    );

    this._subs.add(
      this._router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => {
        if (this._router.url.startsWith('/project/board')) {
          this._applyQueryParams(this._route.snapshot.queryParams);
        }
      })
    );
  }

  setSelectedIssueParam(issueId: string | null): void {
    if (!this._router.url.startsWith('/project/board')) {
      return;
    }
    const current = this._route.snapshot.queryParams.selectedIssue || null;
    if (current === issueId) {
      return;
    }
    void this._navigateWithQueryParams({ selectedIssue: issueId }, false);
  }

  private _navigateWithQueryParams(
    updates: Record<string, string | null>,
    replaceUrl: boolean
  ): Promise<boolean> {
    const tree = this._router.parseUrl(this._router.url);
    const merged: Record<string, string> = { ...(tree.queryParams as Record<string, string>) };
    Object.entries(updates).forEach(([k, v]) => {
      if (v === null || v === undefined || v === '') {
        delete merged[k];
      } else {
        merged[k] = v;
      }
    });
    tree.queryParams = merged;
    return this._router.navigateByUrl(tree, { replaceUrl });
  }

  ngOnDestroy(): void {
    this._subs.unsubscribe();
  }

  private _applyQueryParams(params: Record<string, string | undefined>): void {
    this._applyingFromUrl = true;
    try {
      const searchTerm = typeof params.q === 'string' ? params.q : '';
      const userIds =
        typeof params.assignees === 'string' && params.assignees.trim()
          ? params.assignees.split(',').filter(Boolean)
          : [];
      const onlyMyIssue = params.mine === '1' || params.mine === 'true';
      const ignoreResolved = params.hideDone === '1' || params.hideDone === 'true';

      this._filterStore.update({
        searchTerm,
        userIds,
        onlyMyIssue,
        ignoreResolved
      });

      const lane: BoardSwimlane =
        params.lane === 'assignee' || params.lane === 'priority' ? params.lane : 'none';
      if (this._prefs.snapshot.swimlane !== lane && params.lane !== undefined) {
        this._prefs.setSwimlane(lane);
      }

      const density: BoardDensity =
        params.density === 'compact' ? 'compact' : 'comfortable';
      if (this._prefs.snapshot.density !== density && params.density !== undefined) {
        this._prefs.setDensity(density);
      }

      if (params.selectedIssue && this._openSelectedIssueCb) {
        this._openSelectedIssueCb(params.selectedIssue);
      }
    } finally {
      this._applyingFromUrl = false;
    }
  }
}
