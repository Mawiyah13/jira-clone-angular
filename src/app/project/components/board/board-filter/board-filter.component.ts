import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, Optional, TemplateRef, ViewChild } from '@angular/core';
import { UntypedFormControl, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import { FilterQuery } from '@trungk18/project/state/filter/filter.query';
import { FilterService } from '@trungk18/project/state/filter/filter.service';
import { FilterStore } from '@trungk18/project/state/filter/filter.store';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { ProjectQuery } from '@trungk18/project/state/project/project.query';
import { ProjectService } from '@trungk18/project/state/project/project.service';
import { JUser } from '@trungk18/interface/user';
import { BoardPrefsService } from '@trungk18/project/services/board-prefs.service';
import {
  BoardDensity,
  BoardSwimlane,
  SavedView,
  ThemePreference
} from '@trungk18/project/services/local-storage-persistence.service';
import { ProjectOverlayService } from '@trungk18/project/services/project-overlay.service';
import { UndoToastService } from '@trungk18/project/services/undo-toast.service';
import { ButtonComponent } from '../../../../jira-control/button/button.component';
import { AvatarComponent } from '../../../../jira-control/avatar/avatar.component';
import { NzTooltipDirective } from 'ng-zorro-antd/tooltip';
import { AsyncPipe } from '@angular/common';
import { InputComponent } from '../../../../jira-control/input/input.component';
import { SvgIconComponent } from '../../../../jira-control/svg-icon/svg-icon.component';
import { BottomSheetService } from '../../../../jira-control/bottom-sheet/bottom-sheet.service';

@Component({
  selector: 'board-filter',
  templateUrl: './board-filter.component.html',
  styleUrls: ['./board-filter.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    FormsModule,
    InputComponent,
    NzTooltipDirective,
    AvatarComponent,
    ButtonComponent,
    SvgIconComponent,
    AsyncPipe
  ]
})
@UntilDestroy()
export class BoardFilterComponent implements OnInit {
  @ViewChild('filtersSheetTmpl') filtersSheetTmpl!: TemplateRef<unknown>;

  searchControl: UntypedFormControl = new UntypedFormControl('');
  userIds: string[] = [];
  onlyMyIssue = false;
  ignoreResolved = false;
  users: JUser[] = [];
  density: BoardDensity = 'comfortable';
  swimlane: BoardSwimlane = 'none';
  theme: ThemePreference = 'light';
  savedViews: SavedView[] = [];
  selectMode = false;
  isSavingView = false;
  newViewName = '';

  constructor(
    public projectQuery: ProjectQuery,
    public filterQuery: FilterQuery,
    public filterService: FilterService,
    private _bottomSheet: BottomSheetService,
    private _cdr: ChangeDetectorRef,
    @Optional() public prefs?: BoardPrefsService,
    @Optional() public projectService?: ProjectService,
    @Optional() private _filterStore?: FilterStore,
    @Optional() private _overlay?: ProjectOverlayService,
    @Optional() private _toast?: UndoToastService
  ) {}

  ngOnInit(): void {
    this.searchControl.valueChanges
      .pipe(debounceTime(100), distinctUntilChanged(), untilDestroyed(this))
      .subscribe((term) => {
        this.filterService.updateSearchTerm(term);
      });

    this.filterQuery.all$.pipe(untilDestroyed(this)).subscribe((filter) => {
      if ((this.searchControl.value || '') !== (filter.searchTerm || '')) {
        this.searchControl.setValue(filter.searchTerm || '', { emitEvent: false });
      }
      this.userIds = filter.userIds;
      this.onlyMyIssue = filter.onlyMyIssue;
      this.ignoreResolved = filter.ignoreResolved;
      this._cdr.markForCheck();
    });

    this.projectQuery.users$.pipe(untilDestroyed(this)).subscribe((users) => {
      this.users = users;
      this._cdr.markForCheck();
    });

    this.prefs?.prefs$.pipe(untilDestroyed(this)).subscribe((prefs) => {
      this.density = prefs.density;
      this.swimlane = prefs.swimlane;
      this.theme = prefs.theme;
      this.savedViews = prefs.savedViews;
      this._cdr.markForCheck();
    });

    this.prefs?.selectMode$.pipe(untilDestroyed(this)).subscribe((mode) => {
      this.selectMode = mode;
      this._cdr.markForCheck();
    });
  }

  get activeFilterCount(): number {
    return (
      this.userIds.length +
      (this.onlyMyIssue ? 1 : 0) +
      (this.ignoreResolved ? 1 : 0)
    );
  }

  get selectedUsers(): JUser[] {
    return this.users.filter((u) => this.userIds.includes(u.id));
  }

  isUserSelected(user: JUser): boolean {
    return this.userIds.includes(user.id);
  }

  ignoreResolvedChanged(): void {
    this.filterService.toggleIgnoreResolve();
  }

  onlyMyIssueChanged(): void {
    this.filterService.toggleOnlyMyIssue();
  }

  userChanged(user: JUser): void {
    this.filterService.toggleUserId(user.id);
  }

  resetAll(): void {
    this.searchControl.setValue('');
    this.filterService.resetAll();
  }

  toggleDensity(): void {
    this.prefs?.toggleDensity();
  }

  setSwimlane(lane: BoardSwimlane): void {
    this.prefs?.setSwimlane(lane);
  }

  setTheme(theme: ThemePreference): void {
    this.prefs?.setTheme(theme);
  }

  toggleSelectMode(): void {
    this.prefs?.toggleSelectMode();
  }

  openCommandPalette(): void {
    void this._overlay?.openCommandPalette();
  }

  undo(): void {
    this.projectService?.undo();
  }

  redo(): void {
    this.projectService?.redo();
  }

  saveCurrentView(): void {
    const name = this.newViewName.trim();
    if (!name || !this.prefs) {
      return;
    }
    this.prefs.addSavedView({
      name,
      searchTerm: this.searchControl.value || '',
      userIds: [...this.userIds],
      onlyMyIssue: this.onlyMyIssue,
      ignoreResolved: this.ignoreResolved,
      swimlane: this.swimlane
    });
    this.newViewName = '';
    this.isSavingView = false;
  }

  applySavedView(view: SavedView): void {
    this._filterStore?.update({
      searchTerm: view.searchTerm || '',
      userIds: [...(view.userIds || [])],
      onlyMyIssue: Boolean(view.onlyMyIssue),
      ignoreResolved: Boolean(view.ignoreResolved)
    });
    if (view.swimlane) {
      this.prefs?.setSwimlane(view.swimlane);
    }
  }

  removeSavedView(viewId: string, event: Event): void {
    event.stopPropagation();
    this.prefs?.removeSavedView(viewId);
  }

  exportBoardJson(): void {
    if (!this.projectService) {
      return;
    }
    const json = this.projectService.exportProjectJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jira-clone-board-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this._toast?.show('Exported board JSON');
  }

  onImportFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || !this.projectService) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const res = this.projectService?.importProjectJson(String(reader.result || ''));
      if (res && !res.ok) {
        this._toast?.show(res.error || 'Import failed', { tone: 'danger' });
      }
    };
    reader.readAsText(file);
    input.value = '';
  }

  resetDemoData(): void {
    this.projectService?.resetDemoData();
  }

  openFiltersSheet(): void {
    this._bottomSheet.openTemplate({
      title: 'Filter & View',
      template: this.filtersSheetTmpl
    });
  }

  closeFiltersSheet(): void {
    this._bottomSheet.close();
  }
}
