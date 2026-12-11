import { HttpClient } from '@angular/common/http';
import { Injectable, Optional } from '@angular/core';
import { arrayRemove, arrayUpsert } from '@datorama/akita';
import { JComment } from '@trungk18/interface/comment';
import {
  IssueActivityItem,
  IssuePriority,
  IssueStatus,
  IssueStatusDisplay,
  IssueType,
  JIssue
} from '@trungk18/interface/issue';
import { JProject } from '@trungk18/interface/project';
import { LocalStoragePersistenceService } from '@trungk18/project/services/local-storage-persistence.service';
import { UndoToastService } from '@trungk18/project/services/undo-toast.service';
import { DateUtil } from '@trungk18/project/utils/date';
import { IssueUtil } from '@trungk18/project/utils/issue';
import { RankUtil } from '@trungk18/project/utils/rank';
import { BehaviorSubject, of } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { environment } from 'src/environments/environment';
import { ProjectStore } from './project.store';

interface HistoryEntry {
  label: string;
  snapshot: JProject;
}

const MAX_HISTORY = 30;
const MAX_ACTIVITY_PER_ISSUE = 40;

@Injectable({
  providedIn: 'root'
})
export class ProjectService {
  baseUrl: string;

  private readonly _undoStack$ = new BehaviorSubject<HistoryEntry[]>([]);
  private readonly _redoStack$ = new BehaviorSubject<HistoryEntry[]>([]);
  readonly canUndo$ = this._undoStack$.pipe(map((s) => s.length > 0));
  readonly canRedo$ = this._redoStack$.pipe(map((s) => s.length > 0));

  constructor(
    private _http: HttpClient,
    private _store: ProjectStore,
    @Optional() private _persistence?: LocalStoragePersistenceService,
    @Optional() private _undoToast?: UndoToastService
  ) {
    this.baseUrl = environment.apiUrl;
  }

  setLoading(isLoading: boolean) {
    this._store.setLoading(isLoading);
  }

  getProject() {
    const cached = this._persistence?.loadProjectSnapshot();
    if (cached) {
      this._store.update((state) => ({
        ...state,
        ...cached
      }));
      return;
    }

    this._http
      .get<JProject>(`${this.baseUrl}/project.json`)
      .pipe(
        tap((project) => {
          const normalized = this._persistence ? this._persistence.migrateProject(project) : project;
          this._store.update((state) => ({
            ...state,
            ...normalized
          }));
          this._persistence?.saveProjectSnapshot(this._store.getValue());
        }),
        catchError((error) => {
          this._store.setError(error);
          return of(error);
        })
      )
      .subscribe();
  }

  updateProject(project: Partial<JProject>, options?: { skipUndo?: boolean; label?: string }) {
    if (!options?.skipUndo) {
      this._pushUndo(options?.label || 'Updated project settings');
    }
    this._store.update((state) => ({
      ...state,
      ...project
    }));
    this._persistCurrent();
  }

  updateIssue(
    issue: JIssue,
    options?: { skipUndo?: boolean; actionLabel?: string; showToast?: boolean }
  ) {
    const prev = this._store.getValue().issues.find((x) => x.id === issue.id);
    const activityEntries = prev
      ? this._buildActivityDiff(prev, issue)
      : [this._createActivity(`Created ${issue.type}-${issue.id}`, 'create')];

    const updatedIssue: JIssue = {
      ...issue,
      updatedAt: DateUtil.getNow(),
      activity: [...activityEntries, ...(issue.activity || prev?.activity || [])].slice(
        0,
        MAX_ACTIVITY_PER_ISSUE
      )
    };

    if (!updatedIssue.rank) {
      const colIssues = RankUtil.sortByRank(
        this._store.getValue().issues.filter((x) => x.status === updatedIssue.status && x.id !== updatedIssue.id)
      );
      updatedIssue.rank = RankUtil.between(colIssues[colIssues.length - 1]?.rank, null);
    }

    const label =
      options?.actionLabel ||
      activityEntries[0]?.summary ||
      `${prev ? 'Updated' : 'Created'} ${updatedIssue.type}-${updatedIssue.id}`;

    if (!options?.skipUndo) {
      this._pushUndo(label);
    }

    this._store.update((state) => {
      const issues = arrayUpsert(state.issues, updatedIssue.id, updatedIssue);
      return {
        ...state,
        issues
      };
    });
    this._persistCurrent();

    if (options?.showToast) {
      this._showUndoToast(label);
    }
  }

  applyColumnReorder(
    updatedColumnIssues: JIssue[],
    movedIssue?: JIssue,
    targetStatus?: IssueStatus,
    options?: { skipUndo?: boolean; showToast?: boolean }
  ): void {
    const statusLabel = targetStatus ? IssueStatusDisplay[targetStatus] : undefined;
    const label = movedIssue
      ? statusLabel
        ? `Moved ${movedIssue.type}-${movedIssue.id} to ${statusLabel}`
        : `Reordered ${movedIssue.type}-${movedIssue.id}`
      : 'Reordered issues';

    if (!options?.skipUndo) {
      this._pushUndo(label);
    }

    const now = DateUtil.getNow();
    const updatesById = new Map<string, JIssue>();
    const currentIssues = this._store.getValue().issues;

    updatedColumnIssues.forEach((item, idx) => {
      const existing = currentIssues.find((x) => x.id === item.id);
      const nextStatus = targetStatus ?? item.status;
      const nextRank = RankUtil.initialRank(idx);
      const statusChanged = existing && existing.status !== nextStatus;
      const extraActivity = statusChanged
        ? [
            this._createActivity(
              `Moved from ${IssueStatusDisplay[existing.status]} to ${IssueStatusDisplay[nextStatus]}`,
              'status'
            )
          ]
        : [];
      updatesById.set(item.id, {
        ...(existing || item),
        ...item,
        status: nextStatus,
        listPosition: idx + 1,
        rank: nextRank,
        updatedAt: statusChanged || item.id === movedIssue?.id ? now : existing?.updatedAt || now,
        activity: [...extraActivity, ...(existing?.activity || item.activity || [])].slice(
          0,
          MAX_ACTIVITY_PER_ISSUE
        )
      });
    });

    this._store.update((state) => ({
      ...state,
      issues: state.issues.map((iss) => updatesById.get(iss.id) || iss)
    }));
    this._persistCurrent();

    if (options?.showToast !== false) {
      this._showUndoToast(label);
    }
  }

  quickCreateIssue(title: string, status: IssueStatus, reporterId?: string): JIssue {
    const trimmed = title.trim();
    const state = this._store.getValue();
    const now = DateUtil.getNow();
    const colIssues = RankUtil.sortByRank(state.issues.filter((x) => x.status === status));
    const lastRank = colIssues[colIssues.length - 1]?.rank;
    const id = IssueUtil.getRandomId();
    const issue: JIssue = {
      id,
      title: trimmed,
      type: IssueType.TASK,
      status,
      priority: IssuePriority.MEDIUM,
      listPosition: colIssues.length + 1,
      rank: RankUtil.between(lastRank, null),
      description: '',
      estimate: 0,
      timeSpent: 0,
      timeRemaining: 0,
      createdAt: now,
      updatedAt: now,
      reporterId: reporterId || state.users?.[0]?.id || '',
      userIds: [],
      comments: [],
      projectId: state.id || '',
      labels: [],
      dueDate: null,
      activity: [this._createActivity(`Quick-added in ${IssueStatusDisplay[status]}`, 'create')]
    };
    const label = `Created Task-${id} in ${IssueStatusDisplay[status]}`;
    this._pushUndo(label);
    this._store.update((s) => ({
      ...s,
      issues: [...s.issues, issue]
    }));
    this._persistCurrent();
    this._showUndoToast(label);
    return issue;
  }

  deleteIssue(issueId: string, showToast = true) {
    const target = this._store.getValue().issues.find((x) => x.id === issueId);
    const label = target ? `Deleted ${target.type}-${target.id}` : `Deleted issue ${issueId}`;
    this._pushUndo(label);
    this._store.update((state) => {
      const issues = arrayRemove(state.issues, issueId);
      return {
        ...state,
        issues
      };
    });
    this._persistCurrent();
    if (showToast) {
      this._showUndoToast(label);
    }
  }

  bulkUpdateIssues(issueIds: string[], patch: Partial<JIssue>, actionLabel: string): void {
    const idSet = new Set(issueIds);
    if (!idSet.size) {
      return;
    }
    this._pushUndo(actionLabel);
    const now = DateUtil.getNow();
    const state = this._store.getValue();
    const statusOffsets = new Map<IssueStatus, number>();

    const nextIssues = state.issues.map((issue) => {
      if (!idSet.has(issue.id)) {
        return issue;
      }
      const nextStatus = patch.status ?? issue.status;
      let rank = issue.rank;
      let listPosition = issue.listPosition;
      if (patch.status && patch.status !== issue.status) {
        const currentTargetCol = RankUtil.sortByRank(
          state.issues.filter((x) => x.status === nextStatus)
        );
        const offset = statusOffsets.get(nextStatus) ?? 0;
        statusOffsets.set(nextStatus, offset + 1);
        const idx = currentTargetCol.length + offset;
        rank = RankUtil.initialRank(idx);
        listPosition = idx + 1;
      }
      const updated: JIssue = {
        ...issue,
        ...patch,
        status: nextStatus,
        rank,
        listPosition,
        updatedAt: now
      };
      const entries = this._buildActivityDiff(issue, updated);
      return {
        ...updated,
        activity: [...entries, ...(issue.activity || [])].slice(0, MAX_ACTIVITY_PER_ISSUE)
      };
    });

    this._store.update((s) => ({ ...s, issues: nextIssues }));
    this._persistCurrent();
    this._showUndoToast(actionLabel);
  }

  bulkDeleteIssues(issueIds: string[]): void {
    const idSet = new Set(issueIds);
    if (!idSet.size) {
      return;
    }
    const label = `Deleted ${idSet.size} issue${idSet.size === 1 ? '' : 's'}`;
    this._pushUndo(label);
    this._store.update((state) => ({
      ...state,
      issues: state.issues.filter((x) => !idSet.has(x.id))
    }));
    this._persistCurrent();
    this._showUndoToast(label);
  }

  setWipLimit(status: IssueStatus, limit: number | null): void {
    const current = this._store.getValue().wipLimits || {};
    const nextLimits = { ...current };
    if (limit === null || Number.isNaN(limit) || limit <= 0) {
      delete nextLimits[status];
    } else {
      nextLimits[status] = Math.floor(limit);
    }
    this.updateProject({ wipLimits: nextLimits }, { label: `Updated WIP limit for ${IssueStatusDisplay[status]}` });
  }

  updateIssueComment(issueId: string, comment: JComment) {
    const allIssues = this._store.getValue().issues;
    const issue = allIssues.find((x) => x.id === issueId);
    if (!issue) {
      return;
    }

    const existing = (issue.comments ?? []).some((c) => c.id === comment.id);
    const comments = arrayUpsert(issue.comments ?? [], comment.id, comment);
    const entry = this._createActivity(existing ? 'Edited a comment' : 'Added a comment', 'comment');
    this.updateIssue(
      {
        ...issue,
        comments,
        activity: [entry, ...(issue.activity || [])].slice(0, MAX_ACTIVITY_PER_ISSUE)
      },
      { actionLabel: existing ? 'Edited comment' : 'Added comment', showToast: false }
    );
  }

  undo(): boolean {
    const stack = this._undoStack$.getValue();
    if (!stack.length) {
      return false;
    }
    const last = stack[stack.length - 1];
    const currentSnapshot = this._cloneProject(this._store.getValue());
    this._undoStack$.next(stack.slice(0, -1));
    this._redoStack$.next([...this._redoStack$.getValue(), { label: last.label, snapshot: currentSnapshot }].slice(-MAX_HISTORY));

    this._store.update(() => this._cloneProject(last.snapshot));
    this._persistCurrent();
    this._undoToast?.show(`Undid: ${last.label}`, {
      actionLabel: 'Redo',
      onAction: () => this.redo()
    });
    return true;
  }

  redo(): boolean {
    const stack = this._redoStack$.getValue();
    if (!stack.length) {
      return false;
    }
    const last = stack[stack.length - 1];
    const currentSnapshot = this._cloneProject(this._store.getValue());
    this._redoStack$.next(stack.slice(0, -1));
    this._undoStack$.next([...this._undoStack$.getValue(), { label: last.label, snapshot: currentSnapshot }].slice(-MAX_HISTORY));

    this._store.update(() => this._cloneProject(last.snapshot));
    this._persistCurrent();
    this._undoToast?.show(`Redid: ${last.label}`, {
      actionLabel: 'Undo',
      onAction: () => this.undo()
    });
    return true;
  }

  exportProjectJson(): string {
    return JSON.stringify(this._store.getValue(), null, 2);
  }

  importProjectJson(rawJson: string): { ok: boolean; error?: string } {
    try {
      const parsed = JSON.parse(rawJson);
      const candidate = parsed && typeof parsed === 'object' && 'project' in parsed ? parsed.project : parsed;
      if (!this._persistence?.isValidProject(candidate)) {
        return { ok: false, error: 'Invalid board JSON structure (requires id, name, issues[], users[]).' };
      }
      const migrated = this._persistence.migrateProject(candidate);
      this._pushUndo('Imported board JSON');
      this._store.update(() => migrated);
      this._persistCurrent();
      this._undoToast?.show(`Imported ${migrated.issues.length} issues`, {
        actionLabel: 'Undo',
        onAction: () => this.undo()
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON file.' };
    }
  }

  resetDemoData(): void {
    this._pushUndo('Reset demo data');
    this._persistence?.clearProjectSnapshot();
    this._http
      .get<JProject>(`${this.baseUrl}/project.json`)
      .pipe(
        tap((project) => {
          const normalized = this._persistence ? this._persistence.migrateProject(project) : project;
          this._store.update(() => normalized);
          this._persistCurrent();
          this._showUndoToast('Reset board to demo data');
        }),
        catchError((error) => {
          this._store.setError(error);
          return of(error);
        })
      )
      .subscribe();
  }

  private _pushUndo(label: string): void {
    const current = this._store.getValue();
    if (!current || !current.id) {
      return;
    }
    const stack = this._undoStack$.getValue();
    this._undoStack$.next([...stack, { label, snapshot: this._cloneProject(current) }].slice(-MAX_HISTORY));
    this._redoStack$.next([]);
  }

  private _showUndoToast(label: string): void {
    this._undoToast?.show(label, {
      actionLabel: 'Undo',
      onAction: () => this.undo()
    });
  }

  private _persistCurrent(): void {
    this._persistence?.saveProjectSnapshot(this._store.getValue());
  }

  private _cloneProject(project: JProject): JProject {
    return JSON.parse(JSON.stringify(project)) as JProject;
  }

  private _createActivity(summary: string, field?: string): IssueActivityItem {
    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: DateUtil.getNow(),
      summary,
      field
    };
  }

  private _buildActivityDiff(prev: JIssue, next: JIssue): IssueActivityItem[] {
    const items: IssueActivityItem[] = [];
    if (prev.status !== next.status) {
      items.push(
        this._createActivity(
          `Moved from ${IssueStatusDisplay[prev.status]} to ${IssueStatusDisplay[next.status]}`,
          'status'
        )
      );
    }
    if (prev.title !== next.title) {
      items.push(this._createActivity(`Updated title to "${next.title}"`, 'title'));
    }
    if (prev.priority !== next.priority) {
      items.push(this._createActivity(`Changed priority from ${prev.priority} to ${next.priority}`, 'priority'));
    }
    if (prev.type !== next.type) {
      items.push(this._createActivity(`Changed type from ${prev.type} to ${next.type}`, 'type'));
    }
    if ((prev.description || '') !== (next.description || '')) {
      items.push(this._createActivity('Updated description', 'description'));
    }
    if (prev.dueDate !== next.dueDate) {
      items.push(
        this._createActivity(next.dueDate ? `Set due date to ${next.dueDate}` : 'Cleared due date', 'dueDate')
      );
    }
    const prevAssignees = (prev.userIds || []).join(',');
    const nextAssignees = (next.userIds || []).join(',');
    if (prevAssignees !== nextAssignees) {
      items.push(this._createActivity('Updated assignees', 'assignees'));
    }
    const prevLabels = (prev.labels || []).map((l) => l.name).join(',');
    const nextLabels = (next.labels || []).map((l) => l.name).join(',');
    if (prevLabels !== nextLabels) {
      items.push(this._createActivity('Updated labels', 'labels'));
    }
    return items;
  }
}
