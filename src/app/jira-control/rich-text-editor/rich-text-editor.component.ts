import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
  ViewEncapsulation
} from '@angular/core';
import { ReactiveFormsModule, UntypedFormControl } from '@angular/forms';
import { QuillEditorComponent, QuillModules } from 'ngx-quill';

@Component({
  selector: 'j-rich-text-editor',
  standalone: true,
  imports: [ReactiveFormsModule, QuillEditorComponent],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./rich-text-editor.component.scss'],
  template: `
    <quill-editor
      class="content-editor"
      [styles]="editorStyles"
      [modules]="modules"
      [formControl]="control"
      [placeholder]="placeholder"
      (onEditorCreated)="editorCreated.emit($event)">
    </quill-editor>
  `
})
export class RichTextEditorComponent {
  @Input() control!: UntypedFormControl;
  @Input() modules: QuillModules = {};
  @Input() placeholder = '';
  @Input() editorStyles: Record<string, string> = {};
  @Output() editorCreated = new EventEmitter<unknown>();
}
