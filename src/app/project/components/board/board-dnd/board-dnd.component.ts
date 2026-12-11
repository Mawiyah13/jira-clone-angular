import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, OnInit, Optional, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { CdkDropListGroup } from '@angular/cdk/drag-drop';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { combineLatest } from 'rxjs';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import { IssuePriority, IssueStatus, IssueStatusDisplay, JIssue } from '@trungk18/interface/issue';
import { JUser } from '@trungk18/interface/user';
import { ProjectQuery } from '@trungk18/project/state/project/project.query';
import { ProjectService } from '@trungk18/project/state/project/project.service';
import { AuthQuery } from '@trungk18/project/auth/auth.query';
import { FilterQuery } from '@trungk18/project/state/filter/filter.query';
import { FilterState } from '@trungk18/project/state/filter/filter.store';
import { IssueUtil } from '@trungk18/project/utils/issue';
import { RankUtil } from '@trungk18/project/utils/rank';
import { AccessibilityService } from '@trungk18/core/services/accessibility.service';
import { BoardPrefsService } from '@trungk18/project/services/board-prefs.service';
import { BoardDensity, BoardSwimlane } from '@trungk18/project/services/local-storage-persistence.service';
import { BoardDndListComponent } from '../board-dnd-list/board-dnd-list.component';
import { IssueCardComponent } from '../../issues/issue-card/issue-card.component';
import { AvatarComponent } from '../../../../jira-control/avatar/avatar.component';

interface IssueSnapshot {
  id: string;
  status: IssueStatus;
  listPosition: number;
  rank?: string;
}

export interface SwimlaneRow {
  key: string;
  title: string;
  avatarUrl?: string;
  totalCount: number;
  byStatus: Record<IssueStatus, JIssue[]>;
}

@UntilDestroy()
@Component({
  selector: 'board-dnd',
  templateUrl: './board-dnd.component.html',
  styleUrls: ['./board-dnd.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CdkDropListGroup, CdkScrollable, BoardDndListComponent, IssueCardComponent, AvatarComponent, AsyncPipe]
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
  readonly priorities: IssuePriority[] = [
    IssuePriority.HIGHEST,
    IssuePriority.HIGH,
    IssuePriority.MEDIUM,
    IssuePriority.LOW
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
  wipLimits: Partial<Record<IssueStatus, number>> = {};

  density: BoardDensity = 'comfortable';
  swimlane: BoardSwimlane = 'none';
  selectMode = false;
  selectedIds: string[] = [];
  swimlaneRows: SwimlaneRow[] = [];
  hasLoadedProject = false;
  skeletonCols = [1, 2, 3, 4];

  grabbedIssueId: string | null = null;
  private _grabOriginSnapshots: IssueSnapshot[] | null = null;
  private _latestIssues: JIssue[] = [];
  private _latestUsers: JUser[] = [];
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
    @Optional() private _a11y?: AccessibilityService,
    @Optional() private _prefs?: BoardPrefsService
  ) {}

  ngOnInit(): void {
    this.projectQuery.all$.pipe(untilDestroyed(this)).subscribe((project) => {
      this.hasLoadedProject = Boolean(project?.id);
      this._cdr.markForCheck();
    });

    combineLatest([
      this.projectQuery.issues$,
      this.projectQuery.users$,
      this.projectQuery.wipLimits$,
      this._filterQuery.all$,
      this.authQuery.userId$
    ])
      .pipe(untilDestroyed(this))
      .subscribe(([issues, users, wipLimits, filter, currentUserId]) => {
        this._latestIssues = issues;
        this._latestUsers = users;
        this.wipLimits = wipLimits || {};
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
        this._rebuildSwimlanes();
        this._cdr.markForCheck();
      });

    if (this._prefs) {
      combineLatest([this._prefs.prefs$, this._prefs.selectMode$, this._prefs.selectedIds$])
        .pipe(untilDestroyed(this))
        .subscribe(([prefs, selectMode, selectedIds]) => {
          this.density = prefs.density;
          this.swimlane = prefs.swimlane;
          this.selectMode = selectMode;
          this.selectedIds = selectedIds;
          this._rebuildSwimlanes();
          this._cdr.markForCheck();
        });
    }
  }

  isWipExceeded(status: IssueStatus): boolean {
    const limit = this.wipLimits?.[status];
    return Boolean(limit && limit > 0 && this.statusCounts[status] > limit);
  }

  isLaneCollapsed(key: string): boolean {
    return Boolean(this._prefs?.isLaneCollapsed(key));
  }

  toggleLane(key: string): void {
    this._prefs?.toggleLaneCollapsed(key);
  }

  isSelected(issueId: string): boolean {
    return this.selectedIds.includes(issueId);
  }

  bulkMoveTo(status: IssueStatus): void {
    if (!status) {
      return;
    }
    this._projectService.bulkUpdateIssues(
      this.selectedIds,
      { status },
      `Moved ${this.selectedIds.length} issue${this.selectedIds.length === 1 ? '' : 's'} to ${IssueStatusDisplay[status]}`
    );
    this._prefs?.clearSelection();
  }

  bulkSetPriority(priority: IssuePriority): void {
    if (!priority) {
      return;
    }
    this._projectService.bulkUpdateIssues(
      this.selectedIds,
      { priority },
      `Set priority to ${priority} for ${this.selectedIds.length} issue${this.selectedIds.length === 1 ? '' : 's'}`
    );
    this._prefs?.clearSelection();
  }

  bulkAssignToMe(): void {
    if (!this._latestCurrentUserId) {
      return;
    }
    const targetIds = new Set(this.selectedIds);
    const updated = this._latestIssues.filter((i) => targetIds.has(i.id));
    if (!updated.length) {
      return;
    }
    const firstAssigned = updated[0].userIds.includes(this._latestCurrentUserId);
    updated.forEach((iss) => {
      const nextUsers = firstAssigned
        ? iss.userIds.filter((id) => id !== this._latestCurrentUserId)
        : Array.from(new Set([...iss.userIds, this._latestCurrentUserId]));
      this._projectService.updateIssue(
        { ...iss, userIds: nextUsers },
        { actionLabel: 'Updated assignees', showToast: false }
      );
    });
    this._prefs?.clearSelection();
  }

  bulkDelete(): void {
    this._projectService.bulkDeleteIssues(this.selectedIds);
    this._prefs?.toggleSelectMode(false);
  }

  clearSelection(): void {
    this._prefs?.toggleSelectMode(false);
  }

  retryLoad(): void {
    this._projectService.getProject();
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
      listPosition: i.listPosition,
      rank: i.rank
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
      const restored: JIssue[] = [];
      this._grabOriginSnapshots.forEach((snap) => {
        const current = this._latestIssues.find((i) => i.id === snap.id);
        if (current && (current.status !== snap.status || current.listPosition !== snap.listPosition)) {
          restored.push({
            ...current,
            status: snap.status,
            listPosition: snap.listPosition,
            rank: snap.rank
          });
        }
      });
      if (restored.length) {
        this._projectService.applyColumnReorder(restored, issue, undefined, {
          skipUndo: true,
          showToast: false
        });
      }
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
      this._projectService.applyColumnReorder(reordered, issue, issue.status);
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

    this._projectService.applyColumnReorder(sourceRemaining, undefined, issue.status, {
      skipUndo: true,
      showToast: false
    });
    this._projectService.applyColumnReorder(nextTargetCol, issue, targetStatus);

    this.activeStatus = targetStatus;
    this._focusIssueCard(issue.id);
    this._a11y?.announce(
      `Moved ${issue.type}-${issue.id} to ${IssueStatusDisplay[targetStatus]}, position ${insertIdx + 1} of ${nextTargetCol.length}.`
    );
  }

  private _rebuildSwimlanes(): void {
    if (this.swimlane === 'none') {
      this.swimlaneRows = [];
      return;
    }
    const filtered = RankUtil.sortByRank(
      this._filterIssues(this._latestIssues, this._latestFilter, this._latestCurrentUserId)
    );

    const makeEmptyStatuses = (): Record<IssueStatus, JIssue[]> => ({
      [IssueStatus.BACKLOG]: [],
      [IssueStatus.SELECTED]: [],
      [IssueStatus.IN_PROGRESS]: [],
      [IssueStatus.DONE]: []
    });

    if (this.swimlane === 'priority') {
      const order = [
        IssuePriority.HIGHEST,
        IssuePriority.HIGH,
        IssuePriority.MEDIUM,
        IssuePriority.LOW,
        IssuePriority.LOWEST
      ];
      this.swimlaneRows = order.map((priority) => {
        const matching = filtered.filter((i) => i.priority === priority);
        const byStatus = makeEmptyStatuses();
        matching.forEach((i) => byStatus[i.status]?.push(i));
        return {
          key: `priority-${priority}`,
          title: `${priority} Priority`,
          totalCount: matching.length,
          byStatus
        };
      });
      return;
    }

    // Group by primary assignee (or Unassigned)
    const rows: SwimlaneRow[] = this._latestUsers.map((user) => {
      const matching = filtered.filter((i) => i.userIds.includes(user.id));
      const byStatus = makeEmptyStatuses();
      matching.forEach((i) => byStatus[i.status]?.push(i));
      return {
        key: `user-${user.id}`,
        title: user.name,
        avatarUrl: user.avatarUrl,
        totalCount: matching.length,
        byStatus
      };
    });

    const unassigned = filtered.filter((i) => !i.userIds?.length);
    const unassignedByStatus = makeEmptyStatuses();
    unassigned.forEach((i) => unassignedByStatus[i.status]?.push(i));
    rows.push({
      key: 'user-unassigned',
      title: 'Unassigned',
      totalCount: unassigned.length,
      byStatus: unassignedByStatus
    });

    this.swimlaneRows = rows;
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
    return RankUtil.sortByRank(filtered.filter((x) => x.status === status));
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
