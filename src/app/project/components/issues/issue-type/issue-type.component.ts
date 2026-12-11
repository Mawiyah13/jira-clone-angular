import { Component, Input, OnChanges, OnInit, Optional } from '@angular/core';
import { IssueType, JIssue } from '@trungk18/interface/issue';
import { IssueTypeWithIcon } from '@trungk18/interface/issue-type-icon';
import { ProjectService } from '@trungk18/project/state/project/project.service';
import { IssueUtil } from '@trungk18/project/utils/issue';
import { ProjectConst } from '@trungk18/project/config/const';
import { ViewportService } from '@trungk18/core/services/viewport.service';
import { BottomSheetService } from '@trungk18/jira-control/bottom-sheet/bottom-sheet.service';
import { SvgIconComponent } from '../../../../jira-control/svg-icon/svg-icon.component';
import { NzMenuDirective, NzMenuItemComponent } from 'ng-zorro-antd/menu';
import { NzDropDownDirective, NzDropdownMenuComponent } from 'ng-zorro-antd/dropdown';
import { ButtonComponent } from '../../../../jira-control/button/button.component';

@Component({
  selector: 'issue-type',
  templateUrl: './issue-type.component.html',
  styleUrls: ['./issue-type.component.scss'],
  imports: [ButtonComponent, NzDropDownDirective, NzDropdownMenuComponent, NzMenuDirective, NzMenuItemComponent, SvgIconComponent]
})
export class IssueTypeComponent implements OnInit, OnChanges {
  @Input() issue: JIssue;

  get selectedIssueTypeIcon(): string {
    return IssueUtil.getIssueTypeIcon(this.issue.type);
  }

  issueTypes: IssueTypeWithIcon[];

  constructor(
    private _projectService: ProjectService,
    @Optional() public viewport?: ViewportService,
    @Optional() private _bottomSheet?: BottomSheetService
  ) {
    this.issueTypes = ProjectConst.IssueTypesWithIcon;
  }

  ngOnInit(): void {}

  ngOnChanges(): void {}

  openMobileSheet(): void {
    this._bottomSheet?.openSelect<IssueType>({
      title: 'Change issue type',
      options: this.issueTypes.map((opt) => ({
        value: opt.value,
        label: opt.value.toUpperCase(),
        icon: opt.icon,
        selected: this.isTypeSelected(opt.value)
      })),
      onSelect: (issueType) => this.updateIssue(issueType)
    });
  }

  updateIssue(issueType: IssueType): void {
    this._projectService.updateIssue({
      ...this.issue,
      type: issueType
    });
  }

  isTypeSelected(type: IssueType): boolean {
    return this.issue.type === type;
  }
}
