import { Component, Input, OnInit, HostListener, ElementRef, Optional, ViewChild } from '@angular/core';
import { UntypedFormControl, ReactiveFormsModule } from '@angular/forms';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import { debounceTime } from 'rxjs/operators';
import { JComment } from '@trungk18/interface/comment';
import { JUser } from '@trungk18/interface/user';
import { AuthQuery } from '@trungk18/project/auth/auth.query';
import { ProjectService } from '@trungk18/project/state/project/project.service';
import { LocalStoragePersistenceService } from '@trungk18/project/services/local-storage-persistence.service';
import { ButtonComponent } from '../../../../jira-control/button/button.component';
import { CdkTextareaAutosize } from '@angular/cdk/text-field';
import { DatePipe } from '@angular/common';
import { AvatarComponent } from '../../../../jira-control/avatar/avatar.component';

@Component({
    selector: 'issue-comment',
    templateUrl: './issue-comment.component.html',
    styleUrls: ['./issue-comment.component.scss'],
    imports: [AvatarComponent, CdkTextareaAutosize, ReactiveFormsModule, ButtonComponent, DatePipe]
})
@UntilDestroy()
export class IssueCommentComponent implements OnInit {
  @Input() issueId: string;
  @Input() comment: JComment;
  @Input() createMode: boolean;
  @ViewChild('commentBoxRef') commentBoxRef: ElementRef;
  commentControl: UntypedFormControl;
  user: JUser;
  isEditing: boolean;

  private get _draftKey(): string {
    return `comment:${this.issueId || 'unknown'}`;
  }

  constructor(
    private _authQuery: AuthQuery,
    private projectService: ProjectService,
    @Optional() private _persistence?: LocalStoragePersistenceService
  ) {}

  @HostListener('window:keyup', ['$event'])
  keyEvent(event: KeyboardEvent) {
    if (!this.createMode || this.isEditing) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target && ['input', 'textarea', 'select'].includes(target.tagName.toLowerCase())) {
      return;
    }
    if (event.key === 'M') {
      this.commentBoxRef.nativeElement.focus();
      this.isEditing = true;
    }
  }

  ngOnInit(): void {
    const savedDraft = this.createMode ? this._persistence?.getDraft(this._draftKey) || '' : '';
    this.commentControl = new UntypedFormControl(savedDraft);
    if (savedDraft) {
      this.isEditing = true;
    }
    if (this.createMode) {
      this.commentControl.valueChanges
        .pipe(debounceTime(250), untilDestroyed(this))
        .subscribe((val: string) => {
          this._persistence?.setDraft(this._draftKey, val || '');
        });
    }
    this._authQuery.user$.pipe(untilDestroyed(this)).subscribe((user) => {
      this.user = user;
      if (this.createMode) {
        this.comment = new JComment(this.issueId, this.user);
      }
    });
  }

  onCommentKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.cancelAddComment();
    }
  }

  setCommentEdit(mode: boolean) {
    this.isEditing = mode;
  }

  addComment() {
    const body = (this.commentControl.value || '').trim();
    if (!body) {
      return;
    }
    const now = new Date();
    this.projectService.updateIssueComment(this.issueId, {
      ...this.comment,
      id: `${now.getTime()}`,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      body
    });
    this._persistence?.clearDraft(this._draftKey);
    this.cancelAddComment();
  }

  cancelAddComment() {
    this._persistence?.clearDraft(this._draftKey);
    this.commentControl.patchValue('');
    this.setCommentEdit(false);
  }
}
