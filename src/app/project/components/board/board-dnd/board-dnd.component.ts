import { Component, ElementRef, OnInit, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { CdkDropListGroup } from '@angular/cdk/drag-drop';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { combineLatest } from 'rxjs';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import { IssueStatus, IssueStatusDisplay, JIssue } from '@trungk18/interface/issue';
import { ProjectQuery } from '@trungk18/project/state/project/project.query';
import { AuthQuery } from '@trungk18/project/auth/auth.query';
import { FilterQuery } from '@trungk18/project/state/filter/filter.query';
import { FilterState } from '@trungk18/project/state/filter/filter.store';
import { IssueUtil } from '@trungk18/project/utils/issue';
import { BoardDndListComponent } from '../board-dnd-list/board-dnd-list.component';

@UntilDestroy()
@Component({
  selector: 'board-dnd',
  templateUrl: './board-dnd.component.html',
  styleUrls: ['./board-dnd.component.scss'],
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

  private _isProgrammaticScroll = false;

  constructor(
    public projectQuery: ProjectQuery,
    public authQuery: AuthQuery,
    private _filterQuery: FilterQuery
  ) {}

  ngOnInit(): void {
    combineLatest([
      this.projectQuery.issues$,
      this._filterQuery.all$,
      this.authQuery.userId$
    ])
      .pipe(untilDestroyed(this))
      .subscribe(([issues, filter, currentUserId]) => {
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
