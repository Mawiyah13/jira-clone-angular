import { Component, EventEmitter, Input, OnChanges, OnInit, Optional, Output, SimpleChanges } from '@angular/core';
import { CdkDragHandle } from '@angular/cdk/drag-drop';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzTooltipDirective } from 'ng-zorro-antd/tooltip';
import { NzDropDownDirective, NzDropdownMenuComponent } from 'ng-zorro-antd/dropdown';
import { NzMenuDirective, NzMenuItemComponent } from 'ng-zorro-antd/menu';
import { IssueStatus, IssueStatusDisplay, JIssue } from '@trungk18/interface/issue';
import { IssuePriorityIcon } from '@trungk18/interface/issue-priority-icon';
import { JUser } from '@trungk18/interface/user';
import { ProjectQuery } from '@trungk18/project/state/project/project.query';
import { ProjectService } from '@trungk18/project/state/project/project.service';
import { IssueUtil } from '@trungk18/project/utils/issue';
import { ViewportService } from '@trungk18/core/services/viewport.service';
import { AccessibilityService } from '@trungk18/core/services/accessibility.service';
import { BottomSheetService } from '@trungk18/jira-control/bottom-sheet/bottom-sheet.service';
import { IssueModalComponent } from '../issue-modal/issue-modal.component';
import { SvgIconComponent } from '../../../../jira-control/svg-icon/svg-icon.component';
import { AvatarComponent } from '../../../../jira-control/avatar/avatar.component';

@Component({
  selector: 'issue-card',
  templateUrl: './issue-card.component.html',
  styleUrls: ['./issue-card.component.scss'],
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

  @Output() keyboardGrab = new EventEmitter<JIssue>();
  @Output() keyboardDrop = new EventEmitter<JIssue>();
  @Output() keyboardCancel = new EventEmitter<JIssue>();
  @Output() keyboardArrow = new EventEmitter<{ issue: JIssue; direction: 'up' | 'down' | 'left' | 'right' }>();

  assignees: JUser[] = [];
  issueTypeIcon: string;
  priorityIcon: IssuePriorityIcon;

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
    private _modalService: NzModalService,
    public viewport: ViewportService,
    private _bottomSheet: BottomSheetService,
    @Optional() private _a11y?: AccessibilityService
  ) {}

  get cardAriaLabel(): string {
    const statusLabel = IssueStatusDisplay[this.issue.status] || this.issue.status;
    if (this.isGrabbed) {
      return `Moving ${this.issue.type}-${this.issue.id}: ${this.issue.title}. Use arrow keys to move, Space or Enter to drop, Escape to cancel.`;
    }
    return `${this.issue.type}-${this.issue.id}: ${this.issue.title}. Status ${statusLabel}, priority ${this.issue.priority}.`;
  }

  ngOnInit(): void {
    this._projectQuery.users$.pipe(untilDestroyed(this)).subscribe((users) => {
      this.assignees = (this.issue.userIds || [])
        .map((userId) => users.find((x) => x.id === userId))
        .filter((u): u is JUser => Boolean(u));
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    const issueChange = changes.issue;
    if (issueChange && issueChange.currentValue !== issueChange.previousValue) {
      this.issueTypeIcon = IssueUtil.getIssueTypeIcon(this.issue.type);
      this.priorityIcon = IssueUtil.getIssuePriorityIcon(this.issue.priority);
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

  openIssueModal(issueId: string): void {
    this._modalService.create({
      nzContent: IssueModalComponent,
      nzWidth: 1040,
      nzClosable: false,
      nzFooter: null,
      nzWrapClassName: 'j-mobile-sheet-modal-wrap',
      nzClassName: 'j-mobile-sheet-modal',
      nzData: {
        issue$: this._projectQuery.issueById$(issueId)
      }
    });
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
    const newPosition = this._projectQuery.lastIssuePosition(status) + 1;
    this._projectService.updateIssue({
      ...this.issue,
      status,
      listPosition: newPosition
    });
    this._a11y?.announce(
      `Moved ${this.issue.type}-${this.issue.id} to ${IssueStatusDisplay[status]}, position ${newPosition} of ${newPosition}.`
    );
  }
}
