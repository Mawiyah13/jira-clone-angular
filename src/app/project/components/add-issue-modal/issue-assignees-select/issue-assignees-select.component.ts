import { AfterViewInit, Component, ElementRef, Input, Optional, ViewEncapsulation } from '@angular/core';
import { JUser } from '@trungk18/interface/user';
import { UntypedFormControl, ReactiveFormsModule } from '@angular/forms';
import { UserComponent } from '../../user/user.component';
import { NzSelectComponent, NzOptionComponent } from 'ng-zorro-antd/select';
import { SvgIconComponent } from '../../../../jira-control/svg-icon/svg-icon.component';
import { ViewportService } from '@trungk18/core/services/viewport.service';
import { BottomSheetService } from '@trungk18/jira-control/bottom-sheet/bottom-sheet.service';
import { AccessibilityService } from '@trungk18/core/services/accessibility.service';

@Component({
  selector: 'issue-assignees-select',
  templateUrl: './issue-assignees-select.component.html',
  styleUrls: ['./issue-assignees-select.component.scss'],
  encapsulation: ViewEncapsulation.None,
  imports: [NzSelectComponent, ReactiveFormsModule, NzOptionComponent, UserComponent, SvgIconComponent]
})
export class IssueAssigneesSelectComponent implements AfterViewInit {
  @Input() control: UntypedFormControl;
  @Input() users: JUser[];

  constructor(
    @Optional() public viewport?: ViewportService,
    @Optional() private _bottomSheet?: BottomSheetService,
    @Optional() private _el?: ElementRef<HTMLElement>,
    @Optional() private _a11y?: AccessibilityService
  ) {}

  ngAfterViewInit(): void {
    queueMicrotask(() => this._a11y?.patchNzSelectA11y(this._el?.nativeElement, 'Assignees'));
  }

  getUser(userId: string): JUser | undefined {
    return (this.users || []).find((user) => user.id === userId);
  }

  get selectedUsers(): JUser[] {
    const ids: string[] = Array.isArray(this.control?.value) ? this.control.value : [];
    return ids.map((id) => this.getUser(id)).filter((u): u is JUser => Boolean(u));
  }

  openMobileSheet(): void {
    if (!this._bottomSheet || !this.control || !this.users?.length) {
      return;
    }
    const current: string[] = Array.isArray(this.control.value) ? this.control.value : [];
    this._bottomSheet.openSelect<string>({
      title: 'Select assignees',
      multiple: true,
      options: this.users.map((u) => ({
        value: u.id,
        label: u.name,
        avatarUrl: u.avatarUrl,
        selected: current.includes(u.id)
      })),
      onMultiChange: (vals) => this.control.setValue(vals)
    });
  }
}
