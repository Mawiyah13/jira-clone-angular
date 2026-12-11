import { CdkDragDrop, moveItemInArray, transferArrayItem, CdkDropList, CdkDrag } from '@angular/cdk/drag-drop';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnInit,
  Optional,
  Output,
  ViewChild,
  ViewEncapsulation
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IssueStatus, IssueStatusDisplay, JIssue } from '@trungk18/interface/issue';
import { FilterState } from '@trungk18/project/state/filter/filter.store';
import { ProjectService } from '@trungk18/project/state/project/project.service';
import { ProjectQuery } from '@trungk18/project/state/project/project.query';
import { FilterService } from '@trungk18/project/state/filter/filter.service';
import { Observable, combineLatest } from 'rxjs';
import { untilDestroyed, UntilDestroy } from '@ngneat/until-destroy';
import { FilterQuery } from '@trungk18/project/state/filter/filter.query';
import * as dateFns from 'date-fns';
import { IssueUtil } from '@trungk18/project/utils/issue';
import { AccessibilityService } from '@trungk18/core/services/accessibility.service';
import { BoardDensity } from '@trungk18/project/services/local-storage-persistence.service';
import { IssueCardComponent } from '../../issues/issue-card/issue-card.component';

@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: '[board-dnd-list]',
  templateUrl: './board-dnd-list.component.html',
  styleUrls: ['./board-dnd-list.component.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CdkDropList, IssueCardComponent, CdkDrag, FormsModule]
})
@UntilDestroy()
export class BoardDndListComponent implements OnInit {
  @ViewChild('quickAddInput') quickAddInput?: ElementRef<HTMLInputElement>;

  @Input() status: IssueStatus;
  @Input() currentUserId: string;
  @Input() issues$: Observable<JIssue[]>;
  @Input() grabbedIssueId: string | null = null;
  @Input() density: BoardDensity = 'comfortable';
  @Input() selectMode = false;
  @Input() selectedIds: string[] = [];

  @Output() keyboardGrab = new EventEmitter<JIssue>();
  @Output() keyboardDrop = new EventEmitter<JIssue>();
  @Output() keyboardCancel = new EventEmitter<JIssue>();
  @Output() keyboardArrow = new EventEmitter<{ issue: JIssue; direction: 'up' | 'down' | 'left' | 'right' }>();

  // eslint-disable-next-line @typescript-eslint/naming-convention
  IssueStatusDisplay = IssueStatusDisplay;
  issues: JIssue[] = [];
  hasActiveFilters = false;
  wipLimit: number | null = null;
  isEditingWip = false;
  wipInputVal = '';
  isQuickAddOpen = false;
  quickAddTitle = '';

  get issuesCount(): number {
    return this.issues.length;
  }

  get issueIds(): string[] {
    return this.issues.map((i) => i.id);
  }

  get isWipExceeded(): boolean {
    return Boolean(this.wipLimit && this.wipLimit > 0 && this.issuesCount > this.wipLimit);
  }

  constructor(
    private _projectService: ProjectService,
    private _filterQuery: FilterQuery,
    private _cdr: ChangeDetectorRef,
    @Optional() private _a11y?: AccessibilityService,
    @Optional() private _projectQuery?: ProjectQuery,
    @Optional() private _filterService?: FilterService
  ) {}

  ngOnInit(): void {
    combineLatest([this.issues$, this._filterQuery.all$, this._filterQuery.any$])
      .pipe(untilDestroyed(this))
      .subscribe(([issues, filter, anyFilter]) => {
        this.issues = this.filterIssues(issues, filter);
        this.hasActiveFilters = anyFilter;
        this._cdr.markForCheck();
      });

    this._projectQuery?.wipLimits$.pipe(untilDestroyed(this)).subscribe((limits) => {
      const nextLimit = limits?.[this.status] ?? null;
      this.wipLimit = nextLimit && nextLimit > 0 ? nextLimit : null;
      this._cdr.markForCheck();
    });
  }

  isSelected(issueId: string): boolean {
    return this.selectedIds.includes(issueId);
  }

  openQuickAdd(): void {
    this.isQuickAddOpen = true;
    this._cdr.markForCheck();
    queueMicrotask(() => {
      this.quickAddInput?.nativeElement?.focus();
    });
  }

  closeQuickAdd(): void {
    this.isQuickAddOpen = false;
    this.quickAddTitle = '';
    this._cdr.markForCheck();
  }

  submitQuickAdd(): void {
    const title = this.quickAddTitle.trim();
    if (!title) {
      return;
    }
    const created = this._projectService.quickCreateIssue(title, this.status, this.currentUserId);
    this.quickAddTitle = '';
    this._a11y?.announce(
      `Created ${created.type}-${created.id} in ${IssueStatusDisplay[this.status]}.`
    );
    queueMicrotask(() => {
      this.quickAddInput?.nativeElement?.focus();
    });
  }

  toggleWipEditor(): void {
    this.isEditingWip = !this.isEditingWip;
    this.wipInputVal = this.wipLimit ? String(this.wipLimit) : '';
  }

  saveWipLimit(): void {
    const parsed = Number(this.wipInputVal);
    this._projectService.setWipLimit(this.status, !this.wipInputVal || parsed <= 0 ? null : parsed);
    this.isEditingWip = false;
  }

  clearFilters(): void {
    this._filterService?.resetAll();
  }

  drop(event: CdkDragDrop<JIssue[]>): void {
    const newIssue: JIssue = { ...event.item.data };
    const newIssues = [...event.container.data];
    if (event.previousContainer === event.container) {
      moveItemInArray(newIssues, event.previousIndex, event.currentIndex);
      this._projectService.applyColumnReorder(newIssues, newIssue, this.status);
      this._a11y?.announce(
        `Moved ${newIssue.type}-${newIssue.id} to ${IssueStatusDisplay[this.status]}, position ${event.currentIndex + 1} of ${newIssues.length}.`
      );
    } else {
      transferArrayItem(
        event.previousContainer.data,
        newIssues,
        event.previousIndex,
        event.currentIndex
      );
      const targetStatus = event.container.id as IssueStatus;
      newIssue.status = targetStatus;
      this._projectService.applyColumnReorder(newIssues, newIssue, targetStatus);
      const wipWarning =
        this.wipLimit && newIssues.length > this.wipLimit
          ? ` Warning: WIP limit ${this.wipLimit} exceeded.`
          : '';
      this._a11y?.announce(
        `Moved ${newIssue.type}-${newIssue.id} to ${IssueStatusDisplay[targetStatus]}, position ${event.currentIndex + 1} of ${newIssues.length}.${wipWarning}`
      );
    }
  }

  filterIssues(issues: JIssue[], filter: FilterState): JIssue[] {
    const { onlyMyIssue, ignoreResolved, searchTerm, userIds } = filter;
    return issues.filter((issue) => {
      const isMatchTerm = searchTerm ? IssueUtil.searchString(issue.title, searchTerm) : true;

      const isIncludeUsers = userIds.length
        ? issue.userIds.some((userId) => userIds.includes(userId))
        : true;

      const isMyIssue = onlyMyIssue
        ? this.currentUserId && issue.userIds.includes(this.currentUserId)
        : true;

      const isIgnoreResolved = ignoreResolved ? issue.status !== IssueStatus.DONE : true;

      return isMatchTerm && isIncludeUsers && isMyIssue && isIgnoreResolved;
    });
  }

  isDateWithinThreeDaysFromNow(date: string): boolean {
    const now = new Date();
    const inputDate = new Date(date);
    return dateFns.isAfter(inputDate, dateFns.subDays(now, 3));
  }

  private updateListPosition(newList: JIssue[]): void {
    newList.forEach((issue, idx) => {
      const newIssueWithNewPosition = { ...issue, listPosition: idx + 1 };
      this._projectService.updateIssue(newIssueWithNewPosition);
    });
  }
}
