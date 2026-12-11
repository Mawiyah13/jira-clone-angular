import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  OnChanges,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import { UntypedFormControl, ReactiveFormsModule } from '@angular/forms';
import { JIssue } from '@trungk18/interface/issue';
import { ProjectService } from '@trungk18/project/state/project/project.service';
import { CdkTextareaAutosize } from '@angular/cdk/text-field';

@Component({
  selector: 'issue-title',
  templateUrl: './issue-title.component.html',
  styleUrls: ['./issue-title.component.scss'],
  imports: [CdkTextareaAutosize, ReactiveFormsModule]
})
export class IssueTitleComponent implements OnChanges, AfterViewInit {
  @ViewChild(CdkTextareaAutosize) autosize?: CdkTextareaAutosize;
  @ViewChild('titleInput') titleInput?: ElementRef<HTMLTextAreaElement>;
  @Input() issue: JIssue;
  @Input() autoFocusTitle = false;
  titleControl: UntypedFormControl;

  constructor(private _projectService: ProjectService) {}

  ngOnChanges(changes: SimpleChanges): void {
    const issueChange = changes.issue;
    if (issueChange && issueChange.currentValue !== issueChange.previousValue) {
      this.titleControl = new UntypedFormControl(this.issue.title);
      queueMicrotask(() => this.autosize?.resizeToFitContent(true));
    }
  }

  ngAfterViewInit(): void {
    queueMicrotask(() => {
      this.autosize?.resizeToFitContent(true);
      if (this.autoFocusTitle && this.titleInput?.nativeElement) {
        this.titleInput.nativeElement.focus();
        this.titleInput.nativeElement.select();
      }
    });
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.titleInput?.nativeElement.blur();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.titleControl.setValue(this.issue.title);
      this.titleInput?.nativeElement.blur();
    }
  }

  onBlur() {
    const nextTitle = (this.titleControl.value || '').trim();
    if (!nextTitle) {
      if (this.issue) {
        this.titleControl.setValue(this.issue.title);
      }
      return;
    }
    if (this.issue && nextTitle === this.issue.title) {
      return;
    }
    this._projectService.updateIssue(
      {
        ...this.issue,
        title: nextTitle
      },
      {
        actionLabel: this.issue
          ? `Renamed ${this.issue.type}-${this.issue.id}`
          : 'Renamed issue',
        showToast: Boolean(this.issue)
      }
    );
  }
}
