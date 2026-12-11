import { CdkDragDrop, moveItemInArray, transferArrayItem, CdkDropList, CdkDrag } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, EventEmitter, Input, OnInit, Optional, Output, ViewEncapsulation } from '@angular/core';
import { IssueStatus, IssueStatusDisplay, JIssue } from '@trungk18/interface/issue';
import { FilterState } from '@trungk18/project/state/filter/filter.store';
import { ProjectService } from '@trungk18/project/state/project/project.service';
import { Observable, combineLatest } from 'rxjs';
import { untilDestroyed, UntilDestroy } from '@ngneat/until-destroy';
import { FilterQuery } from '@trungk18/project/state/filter/filter.query';
import * as dateFns from 'date-fns';
import { IssueUtil } from '@trungk18/project/utils/issue';
import { AccessibilityService } from '@trungk18/core/services/accessibility.service';
import { IssueCardComponent } from '../../issues/issue-card/issue-card.component';

@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: '[board-dnd-list]',
  templateUrl: './board-dnd-list.component.html',
  styleUrls: ['./board-dnd-list.component.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CdkDropList, IssueCardComponent, CdkDrag]
})
@UntilDestroy()
export class BoardDndListComponent implements OnInit {
  @Input() status: IssueStatus;
  @Input() currentUserId: string;
  @Input() issues$: Observable<JIssue[]>;
  @Input() grabbedIssueId: string | null = null;

  @Output() keyboardGrab = new EventEmitter<JIssue>();
  @Output() keyboardDrop = new EventEmitter<JIssue>();
  @Output() keyboardCancel = new EventEmitter<JIssue>();
  @Output() keyboardArrow = new EventEmitter<{ issue: JIssue; direction: 'up' | 'down' | 'left' | 'right' }>();

  // eslint-disable-next-line @typescript-eslint/naming-convention
  IssueStatusDisplay = IssueStatusDisplay;
  issues: JIssue[] = [];

  get issuesCount(): number {
    return this.issues.length;
  }

  constructor(
    private _projectService: ProjectService,
    private _filterQuery: FilterQuery,
    private _cdr: ChangeDetectorRef,
    @Optional() private _a11y?: AccessibilityService
  ) {}

  ngOnInit(): void {
    combineLatest([this.issues$, this._filterQuery.all$])
      .pipe(untilDestroyed(this))
      .subscribe(([issues, filter]) => {
        this.issues = this.filterIssues(issues, filter);
        this._cdr.markForCheck();
      });
  }

  drop(event: CdkDragDrop<JIssue[]>): void {
    const newIssue: JIssue = { ...event.item.data };
    const newIssues = [...event.container.data];
    if (event.previousContainer === event.container) {
      moveItemInArray(newIssues, event.previousIndex, event.currentIndex);
      this.updateListPosition(newIssues);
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
      this.updateListPosition(newIssues);
      newIssue.status = targetStatus;
      this._projectService.updateIssue(newIssue);
      this._a11y?.announce(
        `Moved ${newIssue.type}-${newIssue.id} to ${IssueStatusDisplay[targetStatus]}, position ${event.currentIndex + 1} of ${newIssues.length}.`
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
