import {
  Component,
  ElementRef,
  HostListener,
  Inject,
  OnDestroy,
  OnInit,
  ViewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { A11yModule } from '@angular/cdk/a11y';
import { OverlayRef } from '@angular/cdk/overlay';
import { SvgIconComponent } from '../svg-icon/svg-icon.component';
import { AvatarComponent } from '../avatar/avatar.component';
import {
  BottomSheetOption,
  BottomSheetSelectConfig,
  BottomSheetTemplateConfig
} from './bottom-sheet.models';
import { BOTTOM_SHEET_DATA, BOTTOM_SHEET_OVERLAY_REF } from './bottom-sheet.tokens';

export type BottomSheetData =
  | { mode: 'select'; config: BottomSheetSelectConfig<unknown> }
  | { mode: 'template'; config: BottomSheetTemplateConfig };

@Component({
  selector: 'j-bottom-sheet',
  standalone: true,
  imports: [CommonModule, A11yModule, SvgIconComponent, AvatarComponent],
  templateUrl: './bottom-sheet.component.html',
  styleUrls: ['./bottom-sheet.component.scss']
})
export class BottomSheetComponent implements OnInit, OnDestroy {
  @ViewChild('sheetPanel', { static: true }) sheetPanel: ElementRef<HTMLElement>;
  selectedSet = new Set<unknown>();
  private _previouslyFocused: HTMLElement | null = null;
  readonly headingId = `bottom-sheet-title-${Math.random().toString(36).slice(2, 9)}`;

  constructor(
    @Inject(BOTTOM_SHEET_DATA) public data: BottomSheetData,
    @Inject(BOTTOM_SHEET_OVERLAY_REF) private _overlayRef: OverlayRef
  ) {}

  ngOnInit(): void {
    this._previouslyFocused = document.activeElement as HTMLElement | null;
    if (this.data.mode === 'select') {
      this.data.config.options.forEach((opt) => {
        if (opt.selected) {
          this.selectedSet.add(opt.value);
        }
      });
    }
    queueMicrotask(() => {
      this.sheetPanel?.nativeElement?.focus();
    });
  }

  ngOnDestroy(): void {
    if (this._previouslyFocused && typeof this._previouslyFocused.focus === 'function') {
      this._previouslyFocused.focus();
    }
  }

  @HostListener('document:keydown.escape', ['$event'])
  onEscape(event: Event): void {
    event.stopPropagation();
    this.close();
  }

  get title(): string {
    return this.data.config.title;
  }

  isOptionSelected(option: BottomSheetOption<unknown>): boolean {
    return this.selectedSet.has(option.value);
  }

  onOptionClick(option: BottomSheetOption<unknown>): void {
    if (option.disabled || this.data.mode !== 'select') {
      return;
    }
    const cfg = this.data.config;
    if (cfg.multiple) {
      if (this.selectedSet.has(option.value)) {
        this.selectedSet.delete(option.value);
      } else {
        this.selectedSet.add(option.value);
      }
      cfg.onMultiChange?.(Array.from(this.selectedSet));
      return;
    }
    cfg.onSelect?.(option.value);
    this.close();
  }

  close(): void {
    this._overlayRef.dispose();
  }
}
