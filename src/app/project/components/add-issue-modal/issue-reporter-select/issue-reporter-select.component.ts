import { AfterViewInit, Component, ElementRef, Input, Optional } from '@angular/core';
import { UntypedFormControl, ReactiveFormsModule } from '@angular/forms';
import { JUser } from '@trungk18/interface/user';
import { UserComponent } from '../../user/user.component';
import { NzSelectComponent, NzOptionComponent } from 'ng-zorro-antd/select';
import { SvgIconComponent } from '../../../../jira-control/svg-icon/svg-icon.component';
import { ViewportService } from '@trungk18/core/services/viewport.service';
import { BottomSheetService } from '@trungk18/jira-control/bottom-sheet/bottom-sheet.service';
import { AccessibilityService } from '@trungk18/core/services/accessibility.service';

@Component({
  selector: 'issue-reporter-select',
  templateUrl: './issue-reporter-select.component.html',
  styleUrls: ['./issue-reporter-select.component.scss'],
  imports: [NzSelectComponent, ReactiveFormsModule, NzOptionComponent, UserComponent, SvgIconComponent]
})
export class IssueReporterSelectComponent implements AfterViewInit {
  @Input() control: UntypedFormControl;
  @Input() users: JUser[];

  constructor(
    @Optional() public viewport?: ViewportService,
    @Optional() private _bottomSheet?: BottomSheetService,
    @Optional() private _el?: ElementRef<HTMLElement>,
    @Optional() private _a11y?: AccessibilityService
  ) {}

  ngAfterViewInit(): void {
    queueMicrotask(() => this._a11y?.patchNzSelectA11y(this._el?.nativeElement, 'Reporter'));
  }

  getUser(userId: string): JUser | undefined {
    return (this.users || []).find((user) => user.id === userId);
  }

  openMobileSheet(): void {
    if (!this._bottomSheet || !this.control || !this.users?.length) {
      return;
    }
    this._bottomSheet.openSelect<string>({
      title: 'Select reporter',
      options: this.users.map((u) => ({
        value: u.id,
        label: u.name,
        avatarUrl: u.avatarUrl,
        selected: this.control.value === u.id
      })),
      onSelect: (val) => this.control.setValue(val)
    });
  }
}
