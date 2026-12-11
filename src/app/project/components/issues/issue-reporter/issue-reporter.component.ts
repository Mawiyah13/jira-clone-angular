import { Component, Input, OnChanges, Optional, SimpleChanges } from '@angular/core';
import { UntilDestroy } from '@ngneat/until-destroy';
import { JIssue } from '@trungk18/interface/issue';
import { JUser } from '@trungk18/interface/user';
import { ProjectService } from '@trungk18/project/state/project/project.service';
import { ViewportService } from '@trungk18/core/services/viewport.service';
import { BottomSheetService } from '@trungk18/jira-control/bottom-sheet/bottom-sheet.service';
import { NzMenuDirective, NzMenuItemComponent } from 'ng-zorro-antd/menu';
import { UserComponent } from '../../user/user.component';
import { NzDropDownDirective, NzDropdownMenuComponent } from 'ng-zorro-antd/dropdown';
import { ButtonComponent } from '../../../../jira-control/button/button.component';

@Component({
  selector: 'issue-reporter',
  templateUrl: './issue-reporter.component.html',
  styleUrls: ['./issue-reporter.component.scss'],
  imports: [ButtonComponent, NzDropDownDirective, UserComponent, NzDropdownMenuComponent, NzMenuDirective, NzMenuItemComponent]
})
@UntilDestroy()
export class IssueReporterComponent implements OnChanges {
  @Input() issue: JIssue;
  @Input() users: JUser[];
  reporter: JUser;

  constructor(
    private _projectService: ProjectService,
    @Optional() public viewport?: ViewportService,
    @Optional() private _bottomSheet?: BottomSheetService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    const issueChange = changes.issue;
    if (this.users && issueChange?.currentValue !== issueChange?.previousValue) {
      this.reporter = this.users.find((x) => x.id === this.issue.reporterId);
    }
  }

  openMobileSheet(): void {
    if (!this._bottomSheet || !this.users?.length) {
      return;
    }
    this._bottomSheet.openSelect<JUser>({
      title: 'Change reporter',
      options: this.users.map((u) => ({
        value: u,
        label: u.name,
        avatarUrl: u.avatarUrl,
        selected: this.isUserSelected(u)
      })),
      onSelect: (user) => this.updateIssue(user)
    });
  }

  isUserSelected(user: JUser): boolean {
    return user.id === this.issue.reporterId;
  }

  updateIssue(user: JUser): void {
    this._projectService.updateIssue({
      ...this.issue,
      reporterId: user.id
    });
  }
}
