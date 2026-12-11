import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  BoardDensity,
  BoardPreferences,
  BoardSwimlane,
  LocalStoragePersistenceService,
  SavedView,
  ThemePreference
} from './local-storage-persistence.service';

@Injectable({
  providedIn: 'root'
})
export class BoardPrefsService {
  private readonly _prefs$: BehaviorSubject<BoardPreferences>;
  readonly prefs$: Observable<BoardPreferences>;
  readonly density$: Observable<BoardDensity>;
  readonly swimlane$: Observable<BoardSwimlane>;
  readonly savedViews$: Observable<SavedView[]>;
  readonly coachMarksDismissed$: Observable<boolean>;
  readonly theme$: Observable<ThemePreference>;

  private readonly _selectMode$ = new BehaviorSubject<boolean>(false);
  readonly selectMode$ = this._selectMode$.asObservable();

  private readonly _selectedIds$ = new BehaviorSubject<string[]>([]);
  readonly selectedIds$ = this._selectedIds$.asObservable();

  private readonly _activeCardId$ = new BehaviorSubject<string | null>(null);
  readonly activeCardId$ = this._activeCardId$.asObservable();

  private _lastSelectedAnchorId: string | null = null;
  private _mediaQuery: MediaQueryList | null = null;

  constructor(private _persistence: LocalStoragePersistenceService) {
    const initial = this._persistence.loadPreferences();
    this._prefs$ = new BehaviorSubject<BoardPreferences>(initial);
    this.prefs$ = this._prefs$.asObservable();
    this.density$ = this.prefs$.pipe(map((p) => p.density));
    this.swimlane$ = this.prefs$.pipe(map((p) => p.swimlane));
    this.savedViews$ = this.prefs$.pipe(map((p) => p.savedViews));
    this.coachMarksDismissed$ = this.prefs$.pipe(map((p) => p.coachMarksDismissed));
    this.theme$ = this.prefs$.pipe(map((p) => p.theme));
    this._setupSystemThemeListener();
    this._applyThemeToDom(initial.theme);
  }

  get snapshot(): BoardPreferences {
    return this._prefs$.getValue();
  }

  get selectedIds(): string[] {
    return this._selectedIds$.getValue();
  }

  get selectMode(): boolean {
    return this._selectMode$.getValue();
  }

  get activeCardId(): string | null {
    return this._activeCardId$.getValue();
  }

  setActiveCardId(issueId: string | null): void {
    this._activeCardId$.next(issueId);
  }

  setDensity(density: BoardDensity): void {
    this._updatePrefs({ density });
  }

  toggleDensity(): BoardDensity {
    const next: BoardDensity = this.snapshot.density === 'comfortable' ? 'compact' : 'comfortable';
    this.setDensity(next);
    return next;
  }

  setSwimlane(swimlane: BoardSwimlane): void {
    this._updatePrefs({ swimlane });
  }

  toggleLaneCollapsed(laneKey: string): void {
    const existing = this.snapshot.collapsedLanes;
    const collapsedLanes = existing.includes(laneKey)
      ? existing.filter((k) => k !== laneKey)
      : [...existing, laneKey];
    this._updatePrefs({ collapsedLanes });
  }

  isLaneCollapsed(laneKey: string): boolean {
    return this.snapshot.collapsedLanes.includes(laneKey);
  }

  addSavedView(view: Omit<SavedView, 'id'>): SavedView {
    const created: SavedView = {
      ...view,
      id: `view-${Date.now()}`
    };
    this._updatePrefs({
      savedViews: [...this.snapshot.savedViews, created]
    });
    return created;
  }

  removeSavedView(viewId: string): void {
    this._updatePrefs({
      savedViews: this.snapshot.savedViews.filter((v) => v.id !== viewId)
    });
  }

  dismissCoachMarks(): void {
    this._updatePrefs({ coachMarksDismissed: true });
  }

  setTheme(theme: ThemePreference): void {
    this._updatePrefs({ theme });
    this._applyThemeToDom(theme);
  }

  cycleTheme(): ThemePreference {
    const order: ThemePreference[] = ['light', 'dark', 'system'];
    const currentIdx = order.indexOf(this.snapshot.theme);
    const next = order[(currentIdx + 1) % order.length];
    this.setTheme(next);
    return next;
  }

  toggleSelectMode(force?: boolean): void {
    const next = force ?? !this._selectMode$.getValue();
    this._selectMode$.next(next);
    if (!next) {
      this.clearSelection();
    }
  }

  toggleIssueSelected(issueId: string, rangePoolIds?: string[], isShift?: boolean): void {
    const current = this._selectedIds$.getValue();
    if (isShift && this._lastSelectedAnchorId && rangePoolIds?.length) {
      const start = rangePoolIds.indexOf(this._lastSelectedAnchorId);
      const end = rangePoolIds.indexOf(issueId);
      if (start !== -1 && end !== -1) {
        const [low, high] = start < end ? [start, end] : [end, start];
        const rangeIds = rangePoolIds.slice(low, high + 1);
        const merged = Array.from(new Set([...current, ...rangeIds]));
        this._selectedIds$.next(merged);
        return;
      }
    }

    const exists = current.includes(issueId);
    const next = exists ? current.filter((id) => id !== issueId) : [...current, issueId];
    this._selectedIds$.next(next);
    this._lastSelectedAnchorId = issueId;
  }

  clearSelection(): void {
    this._selectedIds$.next([]);
    this._lastSelectedAnchorId = null;
  }

  private _updatePrefs(partial: Partial<BoardPreferences>): void {
    const next = { ...this._prefs$.getValue(), ...partial };
    this._prefs$.next(next);
    this._persistence.savePreferences(next);
  }

  private _setupSystemThemeListener(): void {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return;
    }
    this._mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    this._mediaQuery.addEventListener('change', () => {
      if (this.snapshot.theme === 'system') {
        this._applyThemeToDom('system');
      }
    });
  }

  private _applyThemeToDom(theme: ThemePreference): void {
    if (typeof document === 'undefined') {
      return;
    }
    const root = document.documentElement;
    const isDark =
      theme === 'dark' || (theme === 'system' && Boolean(this._mediaQuery?.matches));
    root.classList.toggle('theme-dark', isDark);
    root.dataset.theme = theme;
  }
}
