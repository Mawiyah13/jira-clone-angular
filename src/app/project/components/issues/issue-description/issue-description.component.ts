import { Component, ElementRef, Input, OnChanges, Optional, SimpleChanges, ViewEncapsulation } from '@angular/core';
import { JIssue } from '@trungk18/interface/issue';
import { UntypedFormControl, ReactiveFormsModule } from '@angular/forms';
import { quillConfiguration } from '@trungk18/project/config/editor';
import { ProjectService } from '@trungk18/project/state/project/project.service';
import { AccessibilityService } from '@trungk18/core/services/accessibility.service';
import { NzIconDirective } from 'ng-zorro-antd/icon';
import { ButtonComponent } from '../../../../jira-control/button/button.component';
import { RichTextEditorComponent } from '../../../../jira-control/rich-text-editor/rich-text-editor.component';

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
  sanitizedDisplayHtml = '';

  constructor(
    private _projectService: ProjectService,
    @Optional() private _el?: ElementRef<HTMLElement>,
    @Optional() private _a11y?: AccessibilityService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    const issueChange = changes.issue;
    if (issueChange && issueChange.currentValue !== issueChange.previousValue) {
      this.descriptionControl = new UntypedFormControl(this.issue.description);
      this.sanitizedDisplayHtml = this._formatDisplayHtml(this.issue.description || '');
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
    this._projectService.updateIssue({
      ...this.issue,
      description: value
    });
    this.sanitizedDisplayHtml = this._formatDisplayHtml(value);
    this.setEditMode(false);
  }

  cancel(): void {
    this.descriptionControl.patchValue(this.issue.description);
    this.setEditMode(false);
  }

  private _formatDisplayHtml(html: string): string {
    return html
      .replace(/<h[1-6][^>]*>\s*(?:<br\s*\/?>|&nbsp;|\s)*<\/h[1-6]>/gi, '<p><br></p>')
      .replace(/<img(?![^>]*loading=)/gi, '<img loading="lazy" decoding="async"');
  }
}
