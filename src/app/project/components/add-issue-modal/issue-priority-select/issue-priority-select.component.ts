import { AfterViewInit, Component, ElementRef, Input, Optional } from '@angular/core';
import { UntypedFormControl, ReactiveFormsModule } from '@angular/forms';
import { IssuePriorityIcon } from '@trungk18/interface/issue-priority-icon';
import { IssueUtil } from '@trungk18/project/utils/issue';
import { IssuePriority } from '@trungk18/interface/issue';
import { ProjectConst } from '@trungk18/project/config/const';
import { SvgIconComponent } from '../../../../jira-control/svg-icon/svg-icon.component';
import { NzSelectComponent, NzOptionComponent } from 'ng-zorro-antd/select';
import { ViewportService } from '@trungk18/core/services/viewport.service';
import { BottomSheetService } from '@trungk18/jira-control/bottom-sheet/bottom-sheet.service';
import { AccessibilityService } from '@trungk18/core/services/accessibility.service';

@Component({
  selector: 'issue-priority-select',
  templateUrl: './issue-priority-select.component.html',
  styleUrls: ['./issue-priority-select.component.scss'],
  imports: [NzSelectComponent, ReactiveFormsModule, NzOptionComponent, SvgIconComponent]
})
export class IssuePrioritySelectComponent implements AfterViewInit {
  @Input() control: UntypedFormControl;
  priorities: IssuePriorityIcon[];

  constructor(
    @Optional() public viewport?: ViewportService,
    @Optional() private _bottomSheet?: BottomSheetService,
    @Optional() private _el?: ElementRef<HTMLElement>,
    @Optional() private _a11y?: AccessibilityService
  ) {
    this.priorities = ProjectConst.PrioritiesWithIcon;
  }

  ngAfterViewInit(): void {
    queueMicrotask(() => this._a11y?.patchNzSelectA11y(this._el?.nativeElement, 'Issue priority'));
  }

  getPriorityIcon(priority: IssuePriority): IssuePriorityIcon {
    return IssueUtil.getIssuePriorityIcon(priority);
  }

  openMobileSheet(): void {
    if (!this._bottomSheet || !this.control) {
      return;
    }
    this._bottomSheet.openSelect<IssuePriority>({
      title: 'Select priority',
      options: this.priorities.map((p) => ({
        value: p.value as IssuePriority,
        label: p.value.toUpperCase(),
        icon: p.icon,
        iconColor: p.color,
        selected: this.control.value === p.value
      })),
      onSelect: (val) => this.control.setValue(val)
    });
  }
}
