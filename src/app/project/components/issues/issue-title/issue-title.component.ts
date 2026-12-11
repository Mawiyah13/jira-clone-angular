import { AfterViewInit, Component, Input, OnChanges, SimpleChanges, ViewChild } from '@angular/core';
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
  @Input() issue: JIssue;
  titleControl: UntypedFormControl;

  constructor(private _projectService: ProjectService) {}

  ngOnChanges(changes: SimpleChanges): void {
    const issueChange = changes.issue;
    if (issueChange.currentValue !== issueChange.previousValue) {
      this.titleControl = new UntypedFormControl(this.issue.title);
      queueMicrotask(() => this.autosize?.resizeToFitContent(true));
    }
  }

  ngAfterViewInit(): void {
    queueMicrotask(() => this.autosize?.resizeToFitContent(true));
  }

  onBlur() {
    this._projectService.updateIssue({
      ...this.issue,
      title: this.titleControl.value
    });
  }
}
