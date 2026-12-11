import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  OnInit,
  Optional,
  ViewChild
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { A11yModule } from '@angular/cdk/a11y';
import { NzModalRef } from 'ng-zorro-antd/modal';
import { IssueStatus, IssueStatusDisplay, JIssue } from '@trungk18/interface/issue';
import { ProjectQuery } from '@trungk18/project/state/project/project.query';
import { ProjectService } from '@trungk18/project/state/project/project.service';
import { FilterService } from '@trungk18/project/state/filter/filter.service';
import { FilterStore } from '@trungk18/project/state/filter/filter.store';
import { BoardPrefsService } from '@trungk18/project/services/board-prefs.service';
import { AccessibilityService } from '@trungk18/core/services/accessibility.service';
import { ProjectOverlayService } from '@trungk18/project/services/project-overlay.service';

interface PaletteItem {
  id: string;
  section: string;
  title: string;
  subtitle?: string;
  shortcut?: string;
  run: () => void;
}

@Component({
  selector: 'command-palette',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, A11yModule],
  template: `
    <div class="palette-shell" cdkTrapFocus [cdkTrapFocusAutoCapture]="true">
      <div class="palette-header">
        <span class="palette-search-icon" aria-hidden="true">⌘</span>
        <input
          #queryInput
          type="text"
          class="palette-input"
          role="combobox"
          aria-expanded="true"
          aria-controls="command-palette-listbox"
          [attr.aria-activedescendant]="activeItemId"
          aria-label="Search issues or run commands"
          placeholder="Type a command or search issues..."
          [(ngModel)]="query"
          (ngModelChange)="rebuildItems()" />
        <button
          type="button"
          class="palette-esc-btn"
          aria-label="Close command palette"
          (click)="close()">
          Esc
        </button>
      </div>

      <div class="sr-only" aria-live="polite">
        {{ filteredItems.length }} command{{ filteredItems.length === 1 ? '' : 's' }} available
      </div>

      <ul
        id="command-palette-listbox"
        class="palette-list"
        role="listbox"
        aria-label="Command palette results">
        @if (!filteredItems.length) {
          <li class="palette-empty">No matching issues or commands for "{{ query }}".</li>
        }
        @for (item of filteredItems; track item.id; let idx = $index) {
          <li
            [id]="'palette-item-' + idx"
            role="option"
            [attr.aria-selected]="idx === selectedIndex"
            class="palette-item"
            [class.is-active]="idx === selectedIndex"
            (mouseenter)="selectedIndex = idx"
            (click)="execute(item)">
            <div class="min-w-0 flex-1">
              <div class="palette-item-title">{{ item.title }}</div>
              @if (item.subtitle) {
                <div class="palette-item-sub">{{ item.subtitle }}</div>
              }
            </div>
            <div class="flex items-center gap-2 flex-shrink-0">
              <span class="palette-badge">{{ item.section }}</span>
              @if (item.shortcut) {
                <kbd class="palette-kbd">{{ item.shortcut }}</kbd>
              }
            </div>
          </li>
        }
      </ul>

      <div class="palette-footer">
        <span>↑↓ Navigate</span>
        <span>Enter Run</span>
        <span>Esc Close</span>
      </div>
    </div>
  `,
  styles: [
    `
      .palette-shell {
        display: flex;
        flex-direction: column;
        background: var(--surface-card, #ffffff);
        color: var(--text-primary, #172b4d);
        border-radius: 10px;
        overflow: hidden;
        max-height: min(76dvh, 520px);
      }

      .palette-header {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 12px 14px;
        border-bottom: 1px solid var(--border-subtle, #dfe1e6);
      }

      .palette-search-icon {
        font-size: 16px;
        color: var(--text-muted, #5e6c84);
        flex-shrink: 0;
      }

      .palette-input {
        flex: 1 1 auto;
        min-width: 0;
        border: 0;
        outline: none;
        background: transparent;
        font-size: 16px;
        color: inherit;
      }

      .palette-esc-btn {
        min-height: 32px;
        padding: 4px 10px;
        border-radius: 6px;
        border: 1px solid var(--border-subtle, #dfe1e6);
        background: var(--surface-subtle, #f4f5f7);
        color: var(--text-secondary, #42526e);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }

      .palette-list {
        flex: 1 1 auto;
        overflow-y: auto;
        margin: 0;
        padding: 6px;
        list-style: none;
      }

      .palette-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 10px 12px;
        min-height: 44px;
        border-radius: 6px;
        cursor: pointer;
      }

      .palette-item.is-active {
        background: var(--surface-hover, #ebecf0);
      }

      .palette-item-title {
        font-size: 14px;
        font-weight: 500;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .palette-item-sub {
        font-size: 12px;
        color: var(--text-muted, #5e6c84);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .palette-badge {
        font-size: 11px;
        font-weight: 600;
        padding: 2px 7px;
        border-radius: 4px;
        background: var(--surface-subtle, #f4f5f7);
        color: var(--text-secondary, #42526e);
      }

      .palette-kbd {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 11px;
        padding: 2px 6px;
        border-radius: 4px;
        border: 1px solid var(--border-subtle, #dfe1e6);
        background: var(--surface-card, #ffffff);
      }

      .palette-empty {
        padding: 24px 12px;
        text-align: center;
        color: var(--text-muted, #5e6c84);
        font-size: 14px;
      }

      .palette-footer {
        display: flex;
        gap: 16px;
        padding: 8px 14px;
        font-size: 12px;
        color: var(--text-muted, #5e6c84);
        border-top: 1px solid var(--border-subtle, #dfe1e6);
        background: var(--surface-subtle, #f4f5f7);
      }
    `
  ]
})
export class CommandPaletteComponent implements OnInit, AfterViewInit {
  @ViewChild('queryInput') queryInput?: ElementRef<HTMLInputElement>;

  query = '';
  selectedIndex = 0;
  filteredItems: PaletteItem[] = [];
  private _allItems: PaletteItem[] = [];

  get activeItemId(): string | null {
    return this.filteredItems.length ? `palette-item-${this.selectedIndex}` : null;
  }

  constructor(
    private _modalRef: NzModalRef,
    private _projectQuery: ProjectQuery,
    private _projectService: ProjectService,
    private _filterService: FilterService,
    private _filterStore: FilterStore,
    private _prefs: BoardPrefsService,
    private _overlay: ProjectOverlayService,
    @Optional() private _el?: ElementRef<HTMLElement>,
    @Optional() private _a11y?: AccessibilityService
  ) {}

  ngOnInit(): void {
    this._allItems = this._buildAllItems();
    this.rebuildItems();
  }

  ngAfterViewInit(): void {
    queueMicrotask(() => {
      this._a11y?.labelModalContainer(this._el?.nativeElement, 'Command palette');
      this.queryInput?.nativeElement.focus();
    });
  }

  @HostListener('keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (this.filteredItems.length) {
        this.selectedIndex = (this.selectedIndex + 1) % this.filteredItems.length;
      }
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (this.filteredItems.length) {
        this.selectedIndex =
          (this.selectedIndex - 1 + this.filteredItems.length) % this.filteredItems.length;
      }
      return;
    }
    if (event.key === 'Enter' && this.filteredItems[this.selectedIndex]) {
      event.preventDefault();
      this.execute(this.filteredItems[this.selectedIndex]);
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
    }
  }

  rebuildItems(): void {
    const q = this.query.trim().toLowerCase();
    if (!q) {
      this.filteredItems = this._allItems.slice(0, 14);
      this.selectedIndex = 0;
      return;
    }
    this.filteredItems = this._allItems
      .filter((item) => this._fuzzyMatch(`${item.section} ${item.title} ${item.subtitle || ''}`, q))
      .slice(0, 16);
    this.selectedIndex = 0;
  }

  execute(item: PaletteItem): void {
    this.close();
    item.run();
  }

  close(): void {
    this._modalRef.close();
  }

  private _fuzzyMatch(text: string, query: string): boolean {
    const hay = text.toLowerCase();
    if (hay.includes(query)) {
      return true;
    }
    let qi = 0;
    for (let i = 0; i < hay.length && qi < query.length; i++) {
      if (hay[i] === query[qi]) {
        qi += 1;
      }
    }
    return qi === query.length;
  }

  private _buildAllItems(): PaletteItem[] {
    const state = this._projectQuery.getValue();
    const filter = this._filterStore.getValue();
    const activeId = this._prefs.activeCardId;
    const activeIssue: JIssue | undefined = activeId
      ? state.issues.find((i) => i.id === activeId)
      : undefined;

    const items: PaletteItem[] = [
      {
        id: 'cmd-create',
        section: 'Action',
        title: 'Create new issue',
        shortcut: 'C',
        run: () => void this._overlay.openCreateIssueModal()
      },
      {
        id: 'cmd-search',
        section: 'Action',
        title: 'Open issue search drawer',
        shortcut: '/',
        run: () => void this._overlay.openSearchDrawer()
      },
      {
        id: 'cmd-filter-mine',
        section: 'Filter',
        title: filter.onlyMyIssue ? 'Disable "Only My Issues" filter' : 'Enable "Only My Issues" filter',
        run: () => this._filterService.toggleOnlyMyIssue()
      },
      {
        id: 'cmd-filter-resolved',
        section: 'Filter',
        title: filter.ignoreResolved ? 'Show Resolved issues' : 'Ignore Resolved issues',
        run: () => this._filterService.toggleIgnoreResolve()
      },
      {
        id: 'cmd-filter-clear',
        section: 'Filter',
        title: 'Clear all active filters',
        run: () => this._filterService.resetAll()
      },
      {
        id: 'cmd-density',
        section: 'View',
        title:
          this._prefs.snapshot.density === 'compact'
            ? 'Switch cards to Comfortable density'
            : 'Switch cards to Compact density',
        run: () => this._prefs.toggleDensity()
      },
      {
        id: 'cmd-lane-none',
        section: 'View',
        title: 'Swimlanes: Standard columns (None)',
        run: () => this._prefs.setSwimlane('none')
      },
      {
        id: 'cmd-lane-assignee',
        section: 'View',
        title: 'Swimlanes: Group by Assignee',
        run: () => this._prefs.setSwimlane('assignee')
      },
      {
        id: 'cmd-lane-priority',
        section: 'View',
        title: 'Swimlanes: Group by Priority',
        run: () => this._prefs.setSwimlane('priority')
      },
      {
        id: 'cmd-theme-light',
        section: 'Theme',
        title: 'Theme: Light',
        run: () => this._prefs.setTheme('light')
      },
      {
        id: 'cmd-theme-dark',
        section: 'Theme',
        title: 'Theme: Dark',
        run: () => this._prefs.setTheme('dark')
      },
      {
        id: 'cmd-theme-system',
        section: 'Theme',
        title: 'Theme: System',
        run: () => this._prefs.setTheme('system')
      },
      {
        id: 'cmd-undo',
        section: 'History',
        title: 'Undo last board action',
        shortcut: 'Ctrl+Z',
        run: () => this._projectService.undo()
      },
      {
        id: 'cmd-redo',
        section: 'History',
        title: 'Redo board action',
        shortcut: 'Ctrl+Shift+Z',
        run: () => this._projectService.redo()
      },
      {
        id: 'cmd-shortcuts',
        section: 'Help',
        title: 'Open keyboard shortcuts cheat-sheet',
        shortcut: '?',
        run: () => void this._overlay.openShortcutsModal()
      }
    ];

    if (activeIssue) {
      Object.values(IssueStatus).forEach((status) => {
        if (status !== activeIssue.status) {
          items.push({
            id: `cmd-move-${activeIssue.id}-${status}`,
            section: 'Move',
            title: `Move ${activeIssue.type}-${activeIssue.id} to ${IssueStatusDisplay[status]}`,
            subtitle: activeIssue.title,
            run: () => {
              const targetCol = state.issues
                .filter((x) => x.status === status && x.id !== activeIssue.id)
                .concat([{ ...activeIssue, status }]);
              this._projectService.applyColumnReorder(targetCol, activeIssue, status);
            }
          });
        }
      });
    }

    (state.issues || []).forEach((issue) => {
      items.push({
        id: `issue-${issue.id}`,
        section: 'Issue',
        title: `${issue.type}-${issue.id}: ${issue.title}`,
        subtitle: `${IssueStatusDisplay[issue.status]} • ${issue.priority}`,
        run: () => void this._overlay.openIssueModal(issue.id)
      });
    });

    return items;
  }
}
