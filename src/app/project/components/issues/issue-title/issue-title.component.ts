import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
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
export class IssueTitleComponent implements OnChanges, AfterViewInit, OnDestroy {
  @ViewChild(CdkTextareaAutosize) autosize?: CdkTextareaAutosize;
  @ViewChild('titleInput') titleInput?: ElementRef<HTMLTextAreaElement>;
  @Input() issue: JIssue;
  @Input() autoFocusTitle = false;
  titleControl: UntypedFormControl;
  private _resizeObserver?: ResizeObserver;

  constructor(private _projectService: ProjectService) {}

  ngOnChanges(changes: SimpleChanges): void {
    const issueChange = changes.issue;
    if (issueChange && issueChange.currentValue !== issueChange.previousValue) {
      this.titleControl = new UntypedFormControl(this.issue.title);
      this._scheduleResize();
    }
  }

  ngAfterViewInit(): void {
    this._scheduleResize();
    if (typeof ResizeObserver !== 'undefined' && this.titleInput?.nativeElement) {
      this._resizeObserver = new ResizeObserver(() => this._syncHeight());
      this._resizeObserver.observe(this.titleInput.nativeElement);
    }
    queueMicrotask(() => {
      if (this.autoFocusTitle && this.titleInput?.nativeElement) {
        this.titleInput.nativeElement.focus();
        this.titleInput.nativeElement.select();
      }
    });
  }

  ngOnDestroy(): void {
    this._resizeObserver?.disconnect();
  }

  onInput(): void {
    this._syncHeight();
  }

  private _scheduleResize(): void {
    queueMicrotask(() => this._syncHeight());
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => this._syncHeight());
    }
    setTimeout(() => this._syncHeight(), 80);
  }

  private _syncHeight(): void {
    this.autosize?.resizeToFitContent(true);
    const el = this.titleInput?.nativeElement;
    if (!el) {
      return;
    }
    el.style.height = 'auto';
    if (el.scrollHeight > 0) {
      el.style.height = `${el.scrollHeight}px`;
    }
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
