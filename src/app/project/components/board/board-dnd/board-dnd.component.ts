import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, OnInit, Optional, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { CdkDropListGroup } from '@angular/cdk/drag-drop';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { combineLatest } from 'rxjs';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import { IssueStatus, IssueStatusDisplay, JIssue } from '@trungk18/interface/issue';
import { ProjectQuery } from '@trungk18/project/state/project/project.query';
import { ProjectService } from '@trungk18/project/state/project/project.service';
import { AuthQuery } from '@trungk18/project/auth/auth.query';
import { FilterQuery } from '@trungk18/project/state/filter/filter.query';
import { FilterState } from '@trungk18/project/state/filter/filter.store';
import { IssueUtil } from '@trungk18/project/utils/issue';
import { AccessibilityService } from '@trungk18/core/services/accessibility.service';
import { BoardDndListComponent } from '../board-dnd-list/board-dnd-list.component';

interface IssueSnapshot {
  id: string;
  status: IssueStatus;
  listPosition: number;
}

@UntilDestroy()
@Component({
  selector: 'board-dnd',
  templateUrl: './board-dnd.component.html',
  styleUrls: ['./board-dnd.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CdkDropListGroup, CdkScrollable, BoardDndListComponent, AsyncPipe]
})
export class BoardDndComponent implements OnInit {
  @ViewChild('columnsStrip') columnsStrip?: ElementRef<HTMLElement>;
  @ViewChildren(BoardDndListComponent, { read: ElementRef })
  columnEls?: QueryList<ElementRef<HTMLElement>>;

  issueStatuses: IssueStatus[] = [
    IssueStatus.BACKLOG,
    IssueStatus.SELECTED,
    IssueStatus.IN_PROGRESS,
    IssueStatus.DONE
  ];

  // eslint-disable-next-line @typescript-eslint/naming-convention
  IssueStatusDisplay = IssueStatusDisplay;
  shortStatusLabel: Record<IssueStatus, string> = {
    [IssueStatus.BACKLOG]: 'Backlog',
    [IssueStatus.SELECTED]: 'Selected',
    [IssueStatus.IN_PROGRESS]: 'In progress',
    [IssueStatus.DONE]: 'Done'
  };

  activeStatus: IssueStatus = IssueStatus.BACKLOG;
  statusCounts: Record<IssueStatus, number> = {
    [IssueStatus.BACKLOG]: 0,
    [IssueStatus.SELECTED]: 0,
    [IssueStatus.IN_PROGRESS]: 0,
    [IssueStatus.DONE]: 0
  };

  grabbedIssueId: string | null = null;
  private _grabOriginSnapshots: IssueSnapshot[] | null = null;
  private _latestIssues: JIssue[] = [];
  private _latestFilter: FilterState = {
    searchTerm: '',
    userIds: [],
    onlyMyIssue: false,
    ignoreResolved: false
  };
  private _latestCurrentUserId = '';
  private _isProgrammaticScroll = false;

  constructor(
    public projectQuery: ProjectQuery,
    public authQuery: AuthQuery,
    private _filterQuery: FilterQuery,
    private _projectService: ProjectService,
    private _el: ElementRef<HTMLElement>,
    private _cdr: ChangeDetectorRef,
    @Optional() private _a11y?: AccessibilityService
  ) {}

  ngOnInit(): void {
    combineLatest([
      this.projectQuery.issues$,
      this._filterQuery.all$,
      this.authQuery.userId$
    ])
      .pipe(untilDestroyed(this))
      .subscribe(([issues, filter, currentUserId]) => {
        this._latestIssues = issues;
        this._latestFilter = filter;
        this._latestCurrentUserId = currentUserId;

        const filtered = this._filterIssues(issues, filter, currentUserId);
        const counts: Record<IssueStatus, number> = {
          [IssueStatus.BACKLOG]: 0,
          [IssueStatus.SELECTED]: 0,
          [IssueStatus.IN_PROGRESS]: 0,
          [IssueStatus.DONE]: 0
        };
        filtered.forEach((issue) => {
          if (counts[issue.status] !== undefined) {
            counts[issue.status] += 1;
          }
        });
        this.statusCounts = counts;
        this._cdr.markForCheck();
      });
  }

  selectStatusTab(status: IssueStatus, index: number): void {
    this.activeStatus = status;
    const colEl = this.columnEls?.get(index)?.nativeElement;
    if (colEl) {
      this._isProgrammaticScroll = true;
      colEl.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
      setTimeout(() => {
        this._isProgrammaticScroll = false;
      }, 400);
    }
  }

  onColumnsScroll(): void {
    if (this._isProgrammaticScroll || !this.columnsStrip || !this.columnEls?.length) {
      return;
    }
    const container = this.columnsStrip.nativeElement;
    const center = container.scrollLeft + container.clientWidth / 2;
    let closestIdx = 0;
    let minDistance = Number.POSITIVE_INFINITY;
    this.columnEls.forEach((elRef, idx) => {
      const el = elRef.nativeElement;
      const elCenter = el.offsetLeft + el.offsetWidth / 2;
      const distance = Math.abs(elCenter - center);
      if (distance < minDistance) {
        minDistance = distance;
        closestIdx = idx;
      }
    });
    this.activeStatus = this.issueStatuses[closestIdx];
  }

  onKeyboardGrab(issue: JIssue): void {
    this._grabOriginSnapshots = this._latestIssues.map((i) => ({
      id: i.id,
      status: i.status,
      listPosition: i.listPosition
    }));
    this.grabbedIssueId = issue.id;
    const colIssues = this._getVisibleSortedByStatus(issue.status);
    const pos = colIssues.findIndex((i) => i.id === issue.id) + 1;
    this._a11y?.announce(
      `Grabbed ${issue.type}-${issue.id} in ${IssueStatusDisplay[issue.status]}, position ${pos} of ${colIssues.length}. Use arrow keys to move, Space or Enter to drop, Escape to cancel.`
    );
  }

  onKeyboardDrop(issue: JIssue): void {
    if (this.grabbedIssueId !== issue.id) {
      return;
    }
    const colIssues = this._getVisibleSortedByStatus(issue.status);
    const pos = colIssues.findIndex((i) => i.id === issue.id) + 1;
    this.grabbedIssueId = null;
    this._grabOriginSnapshots = null;
    this._a11y?.announce(
      `Dropped ${issue.type}-${issue.id} in ${IssueStatusDisplay[issue.status]}, position ${pos} of ${colIssues.length}.`
    );
  }

  onKeyboardCancel(issue: JIssue): void {
    if (this.grabbedIssueId !== issue.id) {
      return;
    }
    if (this._grabOriginSnapshots) {
      this._grabOriginSnapshots.forEach((snap) => {
        const current = this._latestIssues.find((i) => i.id === snap.id);
        if (current && (current.status !== snap.status || current.listPosition !== snap.listPosition)) {
          this._projectService.updateIssue({
            ...current,
            status: snap.status,
            listPosition: snap.listPosition
          });
        }
      });
    }
    this.grabbedIssueId = null;
    this._grabOriginSnapshots = null;
    this._focusIssueCard(issue.id);
    this._a11y?.announce(`Cancelled moving ${issue.type}-${issue.id}.`);
  }

  onKeyboardArrow(event: { issue: JIssue; direction: 'up' | 'down' | 'left' | 'right' }): void {
    const { issue, direction } = event;
    if (this.grabbedIssueId !== issue.id) {
      return;
    }

    const currentStatusIdx = this.issueStatuses.indexOf(issue.status);
    const currentCol = this._getVisibleSortedByStatus(issue.status);
    const currentIdx = currentCol.findIndex((i) => i.id === issue.id);
    if (currentIdx === -1) {
      return;
    }

    if (direction === 'up' || direction === 'down') {
      const targetIdx = direction === 'up' ? currentIdx - 1 : currentIdx + 1;
      if (targetIdx < 0 || targetIdx >= currentCol.length) {
        return;
      }
      const reordered = [...currentCol];
      const [moved] = reordered.splice(currentIdx, 1);
      reordered.splice(targetIdx, 0, moved);
      reordered.forEach((item, idx) => {
        this._projectService.updateIssue({ ...item, listPosition: idx + 1 });
      });
      this._focusIssueCard(issue.id);
      this._a11y?.announce(
        `Moved ${issue.type}-${issue.id} to ${IssueStatusDisplay[issue.status]}, position ${targetIdx + 1} of ${reordered.length}.`
      );
      return;
    }

    const targetStatusIdx = direction === 'left' ? currentStatusIdx - 1 : currentStatusIdx + 1;
    if (targetStatusIdx < 0 || targetStatusIdx >= this.issueStatuses.length) {
      return;
    }
    const targetStatus = this.issueStatuses[targetStatusIdx];
    const sourceRemaining = currentCol.filter((i) => i.id !== issue.id);
    const targetCol = this._getVisibleSortedByStatus(targetStatus);
    const insertIdx = Math.min(currentIdx, targetCol.length);
    const nextTargetCol = [...targetCol];
    nextTargetCol.splice(insertIdx, 0, { ...issue, status: targetStatus });

    sourceRemaining.forEach((item, idx) => {
      this._projectService.updateIssue({ ...item, listPosition: idx + 1 });
    });
    nextTargetCol.forEach((item, idx) => {
      this._projectService.updateIssue({ ...item, status: targetStatus, listPosition: idx + 1 });
    });

    this.activeStatus = targetStatus;
    this._focusIssueCard(issue.id);
    this._a11y?.announce(
      `Moved ${issue.type}-${issue.id} to ${IssueStatusDisplay[targetStatus]}, position ${insertIdx + 1} of ${nextTargetCol.length}.`
    );
  }

  private _focusIssueCard(issueId: string): void {
    const tryFocus = () => {
      const target = this._el.nativeElement.querySelector<HTMLElement>(`[data-issue-id="${issueId}"]`);
      if (target) {
        target.focus();
        target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    };
    queueMicrotask(tryFocus);
    setTimeout(tryFocus, 20);
  }

  private _getVisibleSortedByStatus(status: IssueStatus): JIssue[] {
    const filtered = this._filterIssues(this._latestIssues, this._latestFilter, this._latestCurrentUserId);
    return filtered
      .filter((x) => x.status === status)
      .sort((a, b) => a.listPosition - b.listPosition);
  }

  private _filterIssues(
    issues: JIssue[],
    filter: FilterState,
    currentUserId: string
  ): JIssue[] {
    const { onlyMyIssue, ignoreResolved, searchTerm, userIds } = filter;
    return issues.filter((issue) => {
      const isMatchTerm = searchTerm ? IssueUtil.searchString(issue.title, searchTerm) : true;
      const isIncludeUsers = userIds.length
        ? issue.userIds.some((userId) => userIds.includes(userId))
        : true;
      const isMyIssue = onlyMyIssue
        ? currentUserId && issue.userIds.includes(currentUserId)
        : true;
      const isIgnoreResolved = ignoreResolved ? issue.status !== IssueStatus.DONE : true;
      return isMatchTerm && isIncludeUsers && isMyIssue && isIgnoreResolved;
    });
  }
}
