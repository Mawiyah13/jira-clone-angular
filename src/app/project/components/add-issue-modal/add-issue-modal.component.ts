import { AfterViewInit, Component, ElementRef, OnInit, Optional } from '@angular/core';
import { UntypedFormBuilder, UntypedFormGroup, ReactiveFormsModule } from '@angular/forms';
import { IssueType, JIssue, IssueStatus, IssuePriority } from '@trungk18/interface/issue';
import { quillConfiguration } from '@trungk18/project/config/editor';
import { NzModalRef } from 'ng-zorro-antd/modal';
import { ProjectService } from '@trungk18/project/state/project/project.service';
import { IssueUtil } from '@trungk18/project/utils/issue';
import { ProjectQuery } from '@trungk18/project/state/project/project.query';
import { untilDestroyed, UntilDestroy } from '@ngneat/until-destroy';
import { Observable } from 'rxjs';
import { JUser } from '@trungk18/interface/user';
import { tap } from 'rxjs/operators';
import { NoWhitespaceValidator } from '@trungk18/core/validators/no-whitespace.validator';
import { DateUtil } from '@trungk18/project/utils/date';
import { AccessibilityService } from '@trungk18/core/services/accessibility.service';
import { AsyncPipe } from '@angular/common';
import { IssueAssigneesSelectComponent } from './issue-assignees-select/issue-assignees-select.component';
import { IssueReporterSelectComponent } from './issue-reporter-select/issue-reporter-select.component';
import { RichTextEditorComponent } from '../../../jira-control/rich-text-editor/rich-text-editor.component';
import { AutofocusDirective } from '../../../core/directives/autofocus.directive';
import { IssuePrioritySelectComponent } from './issue-priority-select/issue-priority-select.component';
import { IssueTypeSelectComponent } from './issue-type-select/issue-type-select.component';
import { ButtonComponent } from '../../../jira-control/button/button.component';

@Component({
    selector: 'add-issue-modal',
    templateUrl: './add-issue-modal.component.html',
    styleUrls: ['./add-issue-modal.component.scss'],
    imports: [ButtonComponent, ReactiveFormsModule, IssueTypeSelectComponent, IssuePrioritySelectComponent, AutofocusDirective, RichTextEditorComponent, IssueReporterSelectComponent, IssueAssigneesSelectComponent, AsyncPipe]
})
@UntilDestroy()
export class AddIssueModalComponent implements OnInit, AfterViewInit {
  reporterUsers$: Observable<JUser[]>;
  assignees$: Observable<JUser[]>;
  issueForm: UntypedFormGroup;
  editorOptions = quillConfiguration;
  submitAttempted = false;
  userInteractedTitle = false;

  get f() {
    return this.issueForm?.controls;
  }

  get isSummaryInvalid(): boolean {
    const c = this.f?.title;
    return Boolean(c?.invalid && (c?.dirty || this.userInteractedTitle || this.submitAttempted));
  }

  onTitlePointerOrKey(): void {
    this.userInteractedTitle = true;
  }

  constructor(
    private _fb: UntypedFormBuilder,
    private _modalRef: NzModalRef,
    private _projectService: ProjectService,
    private _projectQuery: ProjectQuery,
    @Optional() private _el?: ElementRef<HTMLElement>,
    @Optional() private _a11y?: AccessibilityService
  ) {}

  ngAfterViewInit(): void {
    queueMicrotask(() => {
      this._a11y?.labelModalContainer(this._el?.nativeElement, 'Create issue');
      this._a11y?.patchQuillA11y(this._el?.nativeElement, 'Issue description');
    });
  }

  onEditorCreated(): void {
    queueMicrotask(() => {
      this._a11y?.patchQuillA11y(this._el?.nativeElement, 'Issue description');
    });
  }

  ngOnInit(): void {
    this.initForm();
    this.reporterUsers$ = this._projectQuery.users$.pipe(
      untilDestroyed(this),
      tap((users) => {
        const [user] = users;
        if (user) {
          this.f.reporterId.patchValue(user.id);
        }
      })
    );

    this.assignees$ = this._projectQuery.users$;
  }

  initForm() {
    this.issueForm = this._fb.group({
      type: [IssueType.TASK],
      priority: [IssuePriority.MEDIUM],
      title: ['', NoWhitespaceValidator()],
      description: [''],
      reporterId: [''],
      userIds: [[]]
    });
  }

  submitForm() {
    this.submitAttempted = true;
    if (this.issueForm.invalid) {
      this.issueForm.markAllAsTouched?.();
      return;
    }
    const now = DateUtil.getNow();
    const issue: JIssue = {
      ...this.issueForm.getRawValue(),
      id: IssueUtil.getRandomId(),
      status: IssueStatus.BACKLOG,
      listPosition: this._projectQuery.lastIssuePosition
        ? this._projectQuery.lastIssuePosition(IssueStatus.BACKLOG) + 1
        : 1,
      rank: this._projectQuery.nextRankForStatus
        ? this._projectQuery.nextRankForStatus(IssueStatus.BACKLOG)
        : undefined,
      labels: [],
      dueDate: null,
      createdAt: now,
      updatedAt: now
    };

    this._projectService.updateIssue(issue, {
      actionLabel: `Created ${issue.type}-${issue.id}`,
      showToast: true
    });
    this.closeModal();
  }

  cancel() {
    this.closeModal();
  }

  closeModal() {
    this._modalRef.close();
  }
}
