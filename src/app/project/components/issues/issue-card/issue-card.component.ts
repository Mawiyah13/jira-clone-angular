import { ChangeDetectionStrategy, ChangeDetectorRef, Component, EventEmitter, Input, OnChanges, OnInit, Optional, Output, SimpleChanges } from '@angular/core';
import { CdkDragHandle } from '@angular/cdk/drag-drop';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import { NzTooltipDirective } from 'ng-zorro-antd/tooltip';
import { NzDropDownDirective, NzDropdownMenuComponent } from 'ng-zorro-antd/dropdown';
import { NzMenuDirective, NzMenuItemComponent } from 'ng-zorro-antd/menu';
import { IssueStatus, IssueStatusDisplay, JIssue } from '@trungk18/interface/issue';
import { IssuePriorityIcon } from '@trungk18/interface/issue-priority-icon';
import { JUser } from '@trungk18/interface/user';
import { ProjectQuery } from '@trungk18/project/state/project/project.query';
import { ProjectService } from '@trungk18/project/state/project/project.service';
import { IssueUtil } from '@trungk18/project/utils/issue';
import { RankUtil } from '@trungk18/project/utils/rank';
import { ViewportService } from '@trungk18/core/services/viewport.service';
import { AccessibilityService } from '@trungk18/core/services/accessibility.service';
import { BottomSheetService } from '@trungk18/jira-control/bottom-sheet/bottom-sheet.service';
import { ProjectOverlayService } from '@trungk18/project/services/project-overlay.service';
import { BoardPrefsService } from '@trungk18/project/services/board-prefs.service';
import { BoardDensity } from '@trungk18/project/services/local-storage-persistence.service';
import { SvgIconComponent } from '../../../../jira-control/svg-icon/svg-icon.component';
import { AvatarComponent } from '../../../../jira-control/avatar/avatar.component';

@Component({
  selector: 'issue-card',
  templateUrl: './issue-card.component.html',
  styleUrls: ['./issue-card.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AvatarComponent,
    NzTooltipDirective,
    SvgIconComponent,
    CdkDragHandle,
    NzDropDownDirective,
    NzDropdownMenuComponent,
    NzMenuDirective,
    NzMenuItemComponent
  ]
})
@UntilDestroy()
export class IssueCardComponent implements OnChanges, OnInit {
  @Input() issue: JIssue;
  @Input() isGrabbed = false;
  @Input() density: BoardDensity = 'comfortable';
  @Input() selectMode = false;
  @Input() isSelected = false;
  @Input() columnIssueIds: string[] = [];

  @Output() keyboardGrab = new EventEmitter<JIssue>();
  @Output() keyboardDrop = new EventEmitter<JIssue>();
  @Output() keyboardCancel = new EventEmitter<JIssue>();
  @Output() keyboardArrow = new EventEmitter<{ issue: JIssue; direction: 'up' | 'down' | 'left' | 'right' }>();

  assignees: JUser[] = [];
  issueTypeIcon: string;
  priorityIcon: IssuePriorityIcon;
  descriptionPreview = '';
  isRecentlyUpdated = false;
  isOverdue = false;

  readonly statuses: IssueStatus[] = [
    IssueStatus.BACKLOG,
    IssueStatus.SELECTED,
    IssueStatus.IN_PROGRESS,
    IssueStatus.DONE
  ];
  // eslint-disable-next-line @typescript-eslint/naming-convention
  IssueStatusDisplay = IssueStatusDisplay;

  constructor(
    private _projectQuery: ProjectQuery,
    private _projectService: ProjectService,
    private _overlay: ProjectOverlayService,
    public viewport: ViewportService,
    private _bottomSheet: BottomSheetService,
    private _cdr: ChangeDetectorRef,
    @Optional() private _a11y?: AccessibilityService,
    @Optional() private _prefs?: BoardPrefsService
  ) {}

  get cardAriaLabel(): string {
    const statusLabel = IssueStatusDisplay[this.issue.status] || this.issue.status;
    if (this.isGrabbed) {
      return `Moving ${this.issue.type}-${this.issue.id}: ${this.issue.title}. Use arrow keys to move, Space or Enter to drop, Escape to cancel.`;
    }
    const sel = this.isSelected ? 'Selected. ' : '';
    return `${sel}${this.issue.type}-${this.issue.id}: ${this.issue.title}. Status ${statusLabel}, priority ${this.issue.priority}.`;
  }

  ngOnInit(): void {
    this._projectQuery.users$.pipe(untilDestroyed(this)).subscribe((users) => {
      this.assignees = (this.issue.userIds || [])
        .map((userId) => users.find((x) => x.id === userId))
        .filter((u): u is JUser => Boolean(u));
      this._cdr.markForCheck();
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    const issueChange = changes.issue;
    if (issueChange && issueChange.currentValue !== issueChange.previousValue) {
      this.issueTypeIcon = IssueUtil.getIssueTypeIcon(this.issue.type);
      this.priorityIcon = IssueUtil.getIssuePriorityIcon(this.issue.priority);
      this.descriptionPreview = this._stripHtml(this.issue.description || '');
      this.isRecentlyUpdated = this._checkRecentlyUpdated(this.issue.updatedAt);
      this.isOverdue = this._checkOverdue(this.issue.dueDate, this.issue.status);
    }
  }

  onCardKeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (target && target.closest('.card-move-btn')) {
      return;
    }

    if (this.isGrabbed) {
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        event.stopPropagation();
        this.keyboardDrop.emit(this.issue);
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        this.keyboardCancel.emit(this.issue);
        return;
      }
      const arrowMap: Record<string, 'up' | 'down' | 'left' | 'right'> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right'
      };
      const direction = arrowMap[event.key];
      if (direction) {
        event.preventDefault();
        event.stopPropagation();
        this.keyboardArrow.emit({ issue: this.issue, direction });
      }
      return;
    }

    if (event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();
      this.keyboardGrab.emit(this.issue);
      return;
    }

    if (event.key === 'Enter' && !target?.closest('.card-drag-handle')) {
      event.preventDefault();
      this.openIssueModal(this.issue.id);
    }
  }

  onCardClick(event: MouseEvent): void {
    if (this.selectMode || event.metaKey || event.ctrlKey || event.shiftKey) {
      event.preventDefault();
      event.stopPropagation();
      this._prefs?.toggleIssueSelected(this.issue.id, this.columnIssueIds, event.shiftKey);
      return;
    }
    this.openIssueModal(this.issue.id);
  }

  toggleSelectionCheckbox(event: Event): void {
    event.stopPropagation();
    const isShift = event instanceof MouseEvent ? event.shiftKey : false;
    this._prefs?.toggleIssueSelected(this.issue.id, this.columnIssueIds, isShift);
  }

  onCardFocus(): void {
    this._prefs?.setActiveCardId(this.issue.id);
    this.preloadIssueModal();
  }

  openIssueModal(issueId: string): void {
    void this._overlay.openIssueModal(issueId);
  }

  preloadIssueModal(): void {
    void this._overlay.preloadIssueModal();
  }

  onMoveButtonClick(event: Event): void {
    event.stopPropagation();
    if (this.viewport.isPhone) {
      this._bottomSheet.openSelect<IssueStatus>({
        title: `Move ${this.issue.type}-${this.issue.id} to…`,
        options: this.statuses.map((status) => ({
          value: status,
          label: IssueStatusDisplay[status],
          selected: status === this.issue.status
        })),
        onSelect: (status) => this.moveToStatus(status)
      });
    }
  }

  moveToStatus(status: IssueStatus): void {
    if (status === this.issue.status) {
      return;
    }
    const allIssues = this._projectQuery.getValue().issues;
    const targetCol = RankUtil.sortByRank(
      allIssues.filter((x) => x.status === status && x.id !== this.issue.id)
    ).concat([{ ...this.issue, status }]);
    this._projectService.applyColumnReorder(targetCol, this.issue, status);
    this._a11y?.announce(
      `Moved ${this.issue.type}-${this.issue.id} to ${IssueStatusDisplay[status]}, position ${targetCol.length} of ${targetCol.length}.`
    );
  }

  private _stripHtml(html: string): string {
    const plain = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    return plain.length > 140 ? `${plain.slice(0, 140)}…` : plain;
  }

  private _checkRecentlyUpdated(updatedAt: string): boolean {
    if (!updatedAt) {
      return false;
    }
    const ts = Date.parse(updatedAt);
    return !Number.isNaN(ts) && Date.now() - ts < 15 * 60 * 1000;
  }

  private _checkOverdue(dueDate: string | null | undefined, status: IssueStatus): boolean {
    if (!dueDate || status === IssueStatus.DONE) {
      return false;
    }
    const today = new Date().toISOString().slice(0, 10);
    return dueDate < today;
  }
}
