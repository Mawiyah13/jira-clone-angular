import { Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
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
    private _bottomSheet: BottomSheetService
  ) {}

  ngOnInit(): void {
    this._projectQuery.users$.pipe(untilDestroyed(this)).subscribe((users) => {
      this.assignees = (this.issue.userIds || [])
        .map((userId) => users.find((x) => x.id === userId))
        .filter((u): u is JUser => Boolean(u));
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    const issueChange = changes.issue;
    if (issueChange?.currentValue !== issueChange.previousValue) {
      this.issueTypeIcon = IssueUtil.getIssueTypeIcon(this.issue.type);
      this.priorityIcon = IssueUtil.getIssuePriorityIcon(this.issue.priority);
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
    const newPosition = this._projectQuery.lastIssuePosition(status);
    this._projectService.updateIssue({
      ...this.issue,
      status,
      listPosition: newPosition + 1
    });
  }
}
