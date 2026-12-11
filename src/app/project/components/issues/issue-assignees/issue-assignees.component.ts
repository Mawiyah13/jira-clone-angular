import { Component, Input, OnChanges, OnInit, Optional, SimpleChanges } from '@angular/core';
import { UntilDestroy } from '@ngneat/until-destroy';
import { JIssue } from '@trungk18/interface/issue';
import { JUser } from '@trungk18/interface/user';
import { ProjectService } from '@trungk18/project/state/project/project.service';
import { ViewportService } from '@trungk18/core/services/viewport.service';
import { BottomSheetService } from '@trungk18/jira-control/bottom-sheet/bottom-sheet.service';
import { NzMenuDirective, NzMenuItemComponent } from 'ng-zorro-antd/menu';
import { NzIconDirective } from 'ng-zorro-antd/icon';
import { NzDropDownADirective, NzDropDownDirective, NzDropdownMenuComponent } from 'ng-zorro-antd/dropdown';
import { SvgIconComponent } from '../../../../jira-control/svg-icon/svg-icon.component';
import { UserComponent } from '../../user/user.component';
import { ButtonComponent } from '../../../../jira-control/button/button.component';

@Component({
  selector: 'issue-assignees',
  templateUrl: './issue-assignees.component.html',
  styleUrls: ['./issue-assignees.component.scss'],
  imports: [
    ButtonComponent,
    UserComponent,
    SvgIconComponent,
    NzDropDownADirective,
    NzDropDownDirective,
    NzIconDirective,
    NzDropdownMenuComponent,
    NzMenuDirective,
    NzMenuItemComponent
  ]
})
@UntilDestroy()
export class IssueAssigneesComponent implements OnInit, OnChanges {
  @Input() issue: JIssue;
  @Input() users: JUser[];
  assignees: JUser[] = [];

  constructor(
    private _projectService: ProjectService,
    @Optional() public viewport?: ViewportService,
    @Optional() private _bottomSheet?: BottomSheetService
  ) {}

  ngOnInit(): void {
    this._syncAssignees();
  }

  ngOnChanges(changes: SimpleChanges): void {
    const issueChange = changes.issue;
    if (this.users && issueChange?.currentValue !== issueChange?.previousValue) {
      this._syncAssignees();
    }
  }

  openMobileSheet(): void {
    if (!this._bottomSheet || !this.users?.length) {
      return;
    }
    this._bottomSheet.openSelect<string>({
      title: 'Manage assignees',
      multiple: true,
      options: this.users.map((u) => ({
        value: u.id,
        label: u.name,
        avatarUrl: u.avatarUrl,
        selected: this.issue.userIds.includes(u.id)
      })),
      onMultiChange: (userIds) => {
        this._projectService.updateIssue({
          ...this.issue,
          userIds
        });
      }
    });
  }

  removeUser(userId: string): void {
    const newUserIds = this.issue.userIds.filter((x) => x !== userId);
    this._projectService.updateIssue({
      ...this.issue,
      userIds: newUserIds
    });
  }

  addUserToIssue(user: JUser): void {
    this._projectService.updateIssue({
      ...this.issue,
      userIds: [...this.issue.userIds, user.id]
    });
  }

  isUserSelected(user: JUser): boolean {
    return this.issue.userIds.includes(user.id);
  }

  private _syncAssignees(): void {
    this.assignees = (this.issue?.userIds || [])
      .map((userId) => (this.users || []).find((x) => x.id === userId))
      .filter((u): u is JUser => Boolean(u));
  }
}
