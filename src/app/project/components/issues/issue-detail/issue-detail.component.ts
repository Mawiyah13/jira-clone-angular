import { ChangeDetectionStrategy, Component, Input, Output, EventEmitter, Optional } from '@angular/core';
import { IssueLabel, JIssue } from '@trungk18/interface/issue';
import { ProjectQuery } from '@trungk18/project/state/project/project.query';
import { ProjectService } from '@trungk18/project/state/project/project.service';
import { NzModalService } from 'ng-zorro-antd/modal';
import { IssueDeleteModalComponent } from '../issue-delete-modal/issue-delete-modal.component';
import { DeleteIssueModel } from '@trungk18/interface/ui-model/delete-issue-model';
import { IssueLoaderComponent } from '../issue-loader/issue-loader.component';
import { IssuePriorityComponent } from '../issue-priority/issue-priority.component';
import { IssueAssigneesComponent } from '../issue-assignees/issue-assignees.component';
import { IssueReporterComponent } from '../issue-reporter/issue-reporter.component';
import { IssueStatusComponent } from '../issue-status/issue-status.component';
import { IssueCommentsComponent } from '../issue-comments/issue-comments.component';
import { IssueDescriptionComponent } from '../issue-description/issue-description.component';
import { IssueTitleComponent } from '../issue-title/issue-title.component';
import { ButtonComponent } from '../../../../jira-control/button/button.component';
import { IssueTypeComponent } from '../issue-type/issue-type.component';
import { AsyncPipe, DatePipe } from '@angular/common';

export const PRESET_ISSUE_LABELS: IssueLabel[] = [
  { id: 'frontend', name: 'Frontend', color: '#0052CC' },
  { id: 'backend', name: 'Backend', color: '#006644' },
  { id: 'ux', name: 'UX', color: '#5243AA' },
  { id: 'urgent', name: 'Urgent', color: '#DE350B' },
  { id: 'blocked', name: 'Blocked', color: '#B25000' }
];

@Component({
    selector: 'issue-detail',
    templateUrl: './issue-detail.component.html',
    styleUrls: ['./issue-detail.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [IssueTypeComponent, ButtonComponent, IssueTitleComponent, IssueDescriptionComponent, IssueCommentsComponent, IssueStatusComponent, IssueReporterComponent, IssueAssigneesComponent, IssuePriorityComponent, IssueLoaderComponent, AsyncPipe, DatePipe]
})
export class IssueDetailComponent{
  @Input() issue: JIssue;
  @Input() isShowFullScreenButton: boolean;
  @Input() isShowCloseButton: boolean;
  @Input() autoFocusTitle = false;
  @Output() onClosed = new EventEmitter();
  @Output() onOpenIssue = new EventEmitter<string>();
  @Output() onDelete = new EventEmitter<DeleteIssueModel>();

  readonly availableLabels = PRESET_ISSUE_LABELS;
  activityExpanded = false;

  constructor(
    public projectQuery: ProjectQuery,
    private _modalService: NzModalService,
    @Optional() private _projectService?: ProjectService
  ) {}

  isLabelActive(labelId: string): boolean {
    return Boolean(this.issue?.labels?.some((l) => l.id === labelId));
  }

  toggleLabel(label: IssueLabel): void {
    if (!this.issue || !this._projectService) {
      return;
    }
    const existing = this.issue.labels || [];
    const active = existing.some((l) => l.id === label.id);
    const labels = active ? existing.filter((l) => l.id !== label.id) : [...existing, label];
    this._projectService.updateIssue(
      { ...this.issue, labels },
      { actionLabel: `${active ? 'Removed' : 'Added'} label "${label.name}"`, showToast: true }
    );
  }

  updateDueDate(dueDate: string): void {
    if (!this.issue || !this._projectService) {
      return;
    }
    const normalized = dueDate ? dueDate : null;
    if ((this.issue.dueDate || null) === normalized) {
      return;
    }
    this._projectService.updateIssue(
      { ...this.issue, dueDate: normalized },
      {
        actionLabel: normalized
          ? `Set due date ${normalized} on ${this.issue.type}-${this.issue.id}`
          : `Cleared due date on ${this.issue.type}-${this.issue.id}`,
        showToast: true
      }
    );
  }

  openDeleteIssueModal() {
    this._modalService.create({
      nzContent: IssueDeleteModalComponent,
      nzClosable: false,
      nzFooter: null,
      nzStyle: {
        top: '140px'
      },
      nzData: {
        issueId: this.issue.id,
        onDelete: this.onDelete
      }
    });
  }

  closeModal() {
    this.onClosed.emit();
  }

  openIssuePage() {
    this.onOpenIssue.emit(this.issue.id);
  }
}
