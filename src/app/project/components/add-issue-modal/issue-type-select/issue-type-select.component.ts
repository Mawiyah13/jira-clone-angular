import { AfterViewInit, Component, ElementRef, Input, Optional } from '@angular/core';
import { IssueType } from '@trungk18/interface/issue';
import { IssueUtil } from '@trungk18/project/utils/issue';
import { IssueTypeWithIcon } from '@trungk18/interface/issue-type-icon';
import { UntypedFormControl, ReactiveFormsModule } from '@angular/forms';
import { ProjectConst } from '@trungk18/project/config/const';
import { SvgIconComponent } from '../../../../jira-control/svg-icon/svg-icon.component';
import { NzSelectComponent, NzOptionComponent } from 'ng-zorro-antd/select';
import { ViewportService } from '@trungk18/core/services/viewport.service';
import { BottomSheetService } from '@trungk18/jira-control/bottom-sheet/bottom-sheet.service';
import { AccessibilityService } from '@trungk18/core/services/accessibility.service';

@Component({
  selector: 'issue-type-select',
  templateUrl: './issue-type-select.component.html',
  styleUrls: ['./issue-type-select.component.scss'],
  imports: [NzSelectComponent, ReactiveFormsModule, NzOptionComponent, SvgIconComponent]
})
export class IssueTypeSelectComponent implements AfterViewInit {
  @Input() control: UntypedFormControl;

  issueTypes: IssueTypeWithIcon[];

  constructor(
    @Optional() public viewport?: ViewportService,
    @Optional() private _bottomSheet?: BottomSheetService,
    @Optional() private _el?: ElementRef<HTMLElement>,
    @Optional() private _a11y?: AccessibilityService
  ) {
    this.issueTypes = ProjectConst.IssueTypesWithIcon;
  }

  ngAfterViewInit(): void {
    queueMicrotask(() => this._a11y?.patchNzSelectA11y(this._el?.nativeElement, 'Issue type'));
  }

  getIssueTypeIcon(issueType: IssueType): string {
    return IssueUtil.getIssueTypeIcon(issueType);
  }

  openMobileSheet(): void {
    if (!this._bottomSheet || !this.control) {
      return;
    }
    this._bottomSheet.openSelect<IssueType>({
      title: 'Select issue type',
      options: this.issueTypes.map((type) => ({
        value: type.value,
        label: type.value.toUpperCase(),
        icon: type.icon,
        selected: this.control.value === type.value
      })),
      onSelect: (val) => this.control.setValue(val)
    });
  }
}
