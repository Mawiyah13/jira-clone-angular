import { AfterViewInit, Component, ElementRef, EventEmitter, Inject, Optional } from '@angular/core';
import { NzModalRef, NZ_MODAL_DATA } from 'ng-zorro-antd/modal';
import { DeleteIssueModel } from '@trungk18/interface/ui-model/delete-issue-model';
import { AccessibilityService } from '@trungk18/core/services/accessibility.service';
import { ButtonComponent } from '../../../../jira-control/button/button.component';

@Component({
    selector: 'issue-delete-modal',
    templateUrl: './issue-delete-modal.component.html',
    styleUrls: ['./issue-delete-modal.component.scss'],
    imports: [ButtonComponent]
})
export class IssueDeleteModalComponent implements AfterViewInit {
  issueId: string;

  onDelete = new EventEmitter<DeleteIssueModel>();

  constructor(
    private _modalRef: NzModalRef,
    @Inject(NZ_MODAL_DATA) private modalData: { issueId: string; onDelete: EventEmitter<DeleteIssueModel> },
    @Optional() private _el?: ElementRef<HTMLElement>,
    @Optional() private _a11y?: AccessibilityService
  ) {
    this.issueId = this.modalData.issueId;
    this.onDelete = this.modalData.onDelete;
  }

  ngAfterViewInit(): void {
    queueMicrotask(() => {
      this._a11y?.labelModalContainer(this._el?.nativeElement, 'Delete issue confirmation');
    });
  }

  deleteIssue() {
    this.onDelete.emit(new DeleteIssueModel(this.issueId, this._modalRef));
  }

  closeModal() {
    this._modalRef.close();
  }
}
