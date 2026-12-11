import { Component, Input, OnChanges, OnInit, Optional } from '@angular/core';
import { JIssue, IssuePriority } from '@trungk18/interface/issue';
import { IssuePriorityIcon } from '@trungk18/interface/issue-priority-icon';
import { IssueUtil } from '@trungk18/project/utils/issue';
import { ProjectService } from '@trungk18/project/state/project/project.service';
import { ProjectConst } from '@trungk18/project/config/const';
import { ViewportService } from '@trungk18/core/services/viewport.service';
import { BottomSheetService } from '@trungk18/jira-control/bottom-sheet/bottom-sheet.service';
import { NzMenuDirective, NzMenuItemComponent } from 'ng-zorro-antd/menu';
import { SvgIconComponent } from '../../../../jira-control/svg-icon/svg-icon.component';
import { NzDropDownDirective, NzDropdownMenuComponent } from 'ng-zorro-antd/dropdown';
import { ButtonComponent } from '../../../../jira-control/button/button.component';

@Component({
  selector: 'issue-priority',
  templateUrl: './issue-priority.component.html',
  styleUrls: ['./issue-priority.component.scss'],
  imports: [ButtonComponent, NzDropDownDirective, SvgIconComponent, NzDropdownMenuComponent, NzMenuDirective, NzMenuItemComponent]
})
export class IssuePriorityComponent implements OnInit, OnChanges {
  @Input() issue: JIssue;

  selectedPriority: IssuePriority;
  get selectedPriorityIcon(): IssuePriorityIcon {
    return IssueUtil.getIssuePriorityIcon(this.selectedPriority);
  }

  priorities: IssuePriorityIcon[];

  constructor(
    private _projectService: ProjectService,
    @Optional() public viewport?: ViewportService,
    @Optional() private _bottomSheet?: BottomSheetService
  ) {}

  ngOnInit(): void {
    this.priorities = ProjectConst.PrioritiesWithIcon;
  }

  ngOnChanges(): void {
    this.selectedPriority = this.issue?.priority;
  }

  openMobileSheet(): void {
    this._bottomSheet?.openSelect<IssuePriority>({
      title: 'Change priority',
      options: this.priorities.map((p) => ({
        value: p.value as IssuePriority,
        label: p.value,
        icon: p.icon,
        iconColor: p.color,
        selected: this.isPrioritySelected(p.value as IssuePriority)
      })),
      onSelect: (priority) => this.updateIssue(priority)
    });
  }

  isPrioritySelected(priority: IssuePriority): boolean {
    return priority === this.selectedPriority;
  }

  updateIssue(priority: IssuePriority): void {
    this.selectedPriority = priority;
    this._projectService.updateIssue({
      ...this.issue,
      priority: this.selectedPriority
    });
  }
}
