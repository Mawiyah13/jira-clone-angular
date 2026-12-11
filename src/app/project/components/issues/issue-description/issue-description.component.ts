import {
  Component,
  ElementRef,
  HostListener,
  Input,
  OnChanges,
  Optional,
  SimpleChanges,
  ViewEncapsulation
} from '@angular/core';
import { JIssue } from '@trungk18/interface/issue';
import { UntypedFormControl, ReactiveFormsModule } from '@angular/forms';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import { debounceTime } from 'rxjs/operators';
import { quillConfiguration } from '@trungk18/project/config/editor';
import { ProjectService } from '@trungk18/project/state/project/project.service';
import { AccessibilityService } from '@trungk18/core/services/accessibility.service';
import { LocalStoragePersistenceService } from '@trungk18/project/services/local-storage-persistence.service';
import { NzIconDirective } from 'ng-zorro-antd/icon';
import { ButtonComponent } from '../../../../jira-control/button/button.component';
import { RichTextEditorComponent } from '../../../../jira-control/rich-text-editor/rich-text-editor.component';

@UntilDestroy()
@Component({
  selector: 'issue-description',
  templateUrl: './issue-description.component.html',
  styleUrls: ['./issue-description.component.scss'],
  encapsulation: ViewEncapsulation.None,
  imports: [RichTextEditorComponent, ReactiveFormsModule, ButtonComponent, NzIconDirective]
})
export class IssueDescriptionComponent implements OnChanges {
  @Input() issue: JIssue;
  descriptionControl: UntypedFormControl;
  editorOptions = quillConfiguration;
  isEditing: boolean;
  isWorking: boolean;
  hasRestoredDraft = false;
  sanitizedDisplayHtml = '';

  private get _draftKey(): string {
    return `desc:${this.issue?.id || 'unknown'}`;
  }

  constructor(
    private _projectService: ProjectService,
    @Optional() private _el?: ElementRef<HTMLElement>,
    @Optional() private _a11y?: AccessibilityService,
    @Optional() private _persistence?: LocalStoragePersistenceService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    const issueChange = changes.issue;
    if (issueChange && issueChange.currentValue !== issueChange.previousValue) {
      const savedDraft = this._persistence?.getDraft(this._draftKey);
      this.hasRestoredDraft = Boolean(savedDraft && savedDraft !== this.issue.description);
      this.descriptionControl = new UntypedFormControl(
        this.hasRestoredDraft ? savedDraft : this.issue.description
      );
      this.descriptionControl.valueChanges
        .pipe(debounceTime(300), untilDestroyed(this))
        .subscribe((val: string) => {
          if (this.isEditing) {
            this._persistence?.setDraft(this._draftKey, val || '');
          }
        });
      this.sanitizedDisplayHtml = this._formatDisplayHtml(this.issue.description || '');
    }
  }

  @HostListener('keydown.escape', ['$event'])
  onEscape(event: KeyboardEvent): void {
    if (this.isEditing) {
      event.preventDefault();
      event.stopPropagation();
      this.cancel();
    }
  }

  setEditMode(mode: boolean): void {
    this.isEditing = mode;
  }

  editorCreated(editor: any): void {
    queueMicrotask(() => {
      this._a11y?.patchQuillA11y(this._el?.nativeElement, 'Issue description');
    });
    if (editor && editor.focus) {
      editor.focus();
    }
  }

  save(): void {
    const value = this.descriptionControl.value || '';
    this._persistence?.clearDraft(this._draftKey);
    this.hasRestoredDraft = false;
    this._projectService.updateIssue(
      {
        ...this.issue,
        description: value
      },
      { actionLabel: `Updated ${this.issue.type}-${this.issue.id} description`, showToast: true }
    );
    this.sanitizedDisplayHtml = this._formatDisplayHtml(value);
    this.setEditMode(false);
  }

  cancel(): void {
    this._persistence?.clearDraft(this._draftKey);
    this.hasRestoredDraft = false;
    this.descriptionControl.patchValue(this.issue.description);
    this.setEditMode(false);
  }

  private _formatDisplayHtml(html: string): string {
    return html
      .replace(/<h[1-6][^>]*>\s*(?:<br\s*\/?>|&nbsp;|\s)*<\/h[1-6]>/gi, '<p><br></p>')
      .replace(/<img(?![^>]*loading=)/gi, '<img loading="lazy" decoding="async"');
  }
}
