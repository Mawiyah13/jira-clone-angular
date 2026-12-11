import { Injectable, Optional } from '@angular/core';
import { IssuePriority } from '@trungk18/interface/issue';
import { AuthQuery } from '@trungk18/project/auth/auth.query';
import { ProjectQuery } from '@trungk18/project/state/project/project.query';
import { ProjectService } from '@trungk18/project/state/project/project.service';
import { BoardPrefsService } from './board-prefs.service';
import { ProjectOverlayService } from './project-overlay.service';

@Injectable()
export class KeyboardShortcutsService {
  constructor(
    private _projectQuery: ProjectQuery,
    private _projectService: ProjectService,
    private _authQuery: AuthQuery,
    private _prefs: BoardPrefsService,
    @Optional() private _overlay?: ProjectOverlayService
  ) {}

  handleKeydown(event: KeyboardEvent): void {
    const key = event.key;
    const isMeta = event.metaKey || event.ctrlKey;

    if (isMeta && key.toLowerCase() === 'k') {
      event.preventDefault();
      void this._overlay?.openCommandPalette();
      return;
    }

    if (this._isTypingTarget(event.target)) {
      return;
    }

    if (isMeta && key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) {
        this._projectService.redo();
      } else {
        this._projectService.undo();
      }
      return;
    }

    if (this._overlay?.hasOpenOverlay()) {
      return;
    }

    if (key === '?' || (key === '/' && event.shiftKey)) {
      event.preventDefault();
      void this._overlay?.openShortcutsModal();
      return;
    }

    if (key === 'Escape') {
      if (this._prefs.selectMode || this._prefs.selectedIds.length) {
        event.preventDefault();
        this._prefs.toggleSelectMode(false);
      }
      return;
    }

    if (isMeta || event.altKey) {
      return;
    }

    if (key.toLowerCase() === 'c') {
      event.preventDefault();
      void this._overlay?.openCreateIssueModal();
      return;
    }

    if (key === '/') {
      event.preventDefault();
      const boardSearch = document.querySelector<HTMLInputElement>(
        '.board-search-input input, .mobile-board-search input'
      );
      if (boardSearch && boardSearch.offsetParent !== null) {
        boardSearch.focus();
        boardSearch.select();
      } else {
        void this._overlay?.openSearchDrawer();
      }
      return;
    }

    if (key === 'j' || key === 'k') {
      event.preventDefault();
      this._moveCardFocus(key === 'j' ? 1 : -1);
      return;
    }

    const activeIssueId = this._getFocusedCardId();
    if (!activeIssueId) {
      return;
    }
    const issue = this._projectQuery.getValue().issues.find((x) => x.id === activeIssueId);
    if (!issue) {
      return;
    }

    const lower = key.toLowerCase();
    if (lower === 'e') {
      event.preventDefault();
      void this._overlay?.openIssueModal(issue.id, { focusTitle: true });
      return;
    }

    if (lower === 'm') {
      event.preventDefault();
      const cardEl = document.querySelector<HTMLElement>(`[data-issue-id="${issue.id}"]`);
      const moveBtn = cardEl?.querySelector<HTMLButtonElement>('.card-move-btn');
      moveBtn?.click();
      return;
    }

    if (lower === 'a') {
      event.preventDefault();
      let currentUserId = '';
      this._authQuery.userId$.subscribe((id) => (currentUserId = id)).unsubscribe();
      if (!currentUserId) {
        return;
      }
      const assigned = issue.userIds.includes(currentUserId);
      const userIds = assigned
        ? issue.userIds.filter((id) => id !== currentUserId)
        : [...issue.userIds, currentUserId];
      this._projectService.updateIssue(
        { ...issue, userIds },
        {
          actionLabel: assigned
            ? `Unassigned yourself from ${issue.type}-${issue.id}`
            : `Assigned ${issue.type}-${issue.id} to you`,
          showToast: true
        }
      );
      return;
    }

    const priorityMap: Record<string, IssuePriority> = {
      '1': IssuePriority.HIGHEST,
      '2': IssuePriority.HIGH,
      '3': IssuePriority.MEDIUM,
      '4': IssuePriority.LOW
    };
    const nextPriority = priorityMap[key];
    if (nextPriority && issue.priority !== nextPriority) {
      event.preventDefault();
      this._projectService.updateIssue(
        { ...issue, priority: nextPriority },
        {
          actionLabel: `Set ${issue.type}-${issue.id} priority to ${nextPriority}`,
          showToast: true
        }
      );
    }
  }

  private _moveCardFocus(delta: 1 | -1): void {
    const cards = Array.from(document.querySelectorAll<HTMLElement>('.issue[data-issue-id]')).filter(
      (el) => el.offsetParent !== null
    );
    if (!cards.length) {
      return;
    }
    const activeEl = document.activeElement as HTMLElement | null;
    const currentCard = activeEl?.closest<HTMLElement>('.issue[data-issue-id]');
    const currentIdx = currentCard ? cards.indexOf(currentCard) : -1;
    const nextIdx =
      currentIdx === -1
        ? delta > 0
          ? 0
          : cards.length - 1
        : (currentIdx + delta + cards.length) % cards.length;
    const target = cards[nextIdx];
    target.focus();
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const issueId = target.getAttribute('data-issue-id');
    if (issueId) {
      this._prefs.setActiveCardId(issueId);
    }
  }

  private _getFocusedCardId(): string | null {
    const activeEl = document.activeElement as HTMLElement | null;
    const card = activeEl?.closest<HTMLElement>('.issue[data-issue-id]');
    return card?.getAttribute('data-issue-id') || this._prefs.activeCardId;
  }

  private _isTypingTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) {
      return false;
    }
    const tag = target.tagName.toLowerCase();
    return (
      tag === 'input' ||
      tag === 'textarea' ||
      tag === 'select' ||
      target.isContentEditable ||
      Boolean(target.closest('.ql-editor'))
    );
  }
}
