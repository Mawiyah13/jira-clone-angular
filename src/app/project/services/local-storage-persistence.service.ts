import { Injectable } from '@angular/core';
import { IssuePriority, IssueStatus, IssueType, JIssue } from '@trungk18/interface/issue';
import { JProject, ProjectCategory } from '@trungk18/interface/project';
import { RankUtil } from '@trungk18/project/utils/rank';

export type BoardDensity = 'comfortable' | 'compact';
export type BoardSwimlane = 'none' | 'assignee' | 'priority';
export type ThemePreference = 'light' | 'dark' | 'system';

export interface SavedView {
  id: string;
  name: string;
  searchTerm: string;
  userIds: string[];
  onlyMyIssue: boolean;
  ignoreResolved: boolean;
  swimlane?: BoardSwimlane;
}

export interface BoardPreferences {
  density: BoardDensity;
  swimlane: BoardSwimlane;
  collapsedLanes: string[];
  savedViews: SavedView[];
  coachMarksDismissed: boolean;
  theme: ThemePreference;
}

interface StoredProjectEnvelope {
  version: number;
  project: JProject;
}

const PROJECT_STORAGE_KEY = 'jira_clone_project_v1';
const LEGACY_AKITA_PROJECT_KEY = 'project';
const PREFS_STORAGE_KEY = 'jira_clone_prefs_v1';
const DRAFTS_STORAGE_KEY = 'jira_clone_drafts_v1';
const CURRENT_SCHEMA_VERSION = 1;

export const DEFAULT_PREFS: BoardPreferences = {
  density: 'comfortable',
  swimlane: 'none',
  collapsedLanes: [],
  savedViews: [],
  coachMarksDismissed: false,
  theme: 'light'
};

@Injectable({
  providedIn: 'root'
})
export class LocalStoragePersistenceService {
  loadProjectSnapshot(): JProject | null {
    const storage = this._getStorage();
    if (!storage) {
      return null;
    }

    const raw = storage.getItem(PROJECT_STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as StoredProjectEnvelope | JProject;
        const candidate =
          parsed && typeof parsed === 'object' && 'project' in parsed
            ? (parsed as StoredProjectEnvelope).project
            : (parsed as JProject);
        if (this.isValidProject(candidate)) {
          return this.migrateProject(candidate);
        }
      } catch {
        // Corrupted JSON falls back cleanly
      }
    }

    const legacyRaw = storage.getItem(LEGACY_AKITA_PROJECT_KEY);
    if (legacyRaw) {
      try {
        const legacy = JSON.parse(legacyRaw) as JProject;
        if (this.isValidProject(legacy)) {
          const migrated = this.migrateProject(legacy);
          this.saveProjectSnapshot(migrated);
          return migrated;
        }
      } catch {
        // Ignore invalid legacy data
      }
    }

    return null;
  }

  saveProjectSnapshot(project: JProject): void {
    const storage = this._getStorage();
    if (!storage || !this.isValidProject(project)) {
      return;
    }
    try {
      const envelope: StoredProjectEnvelope = {
        version: CURRENT_SCHEMA_VERSION,
        project
      };
      storage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(envelope));
    } catch {
      // Ignore quota exceeded gracefully
    }
  }

  clearProjectSnapshot(): void {
    this._getStorage()?.removeItem(PROJECT_STORAGE_KEY);
  }

  isValidProject(candidate: unknown): candidate is JProject {
    if (!candidate || typeof candidate !== 'object') {
      return false;
    }
    const obj = candidate as Partial<JProject>;
    if (
      typeof obj.id !== 'string' ||
      typeof obj.name !== 'string' ||
      !Array.isArray(obj.issues) ||
      !Array.isArray(obj.users)
    ) {
      return false;
    }
    return obj.issues.every(
      (issue) =>
        issue &&
        typeof issue === 'object' &&
        typeof issue.id === 'string' &&
        typeof issue.title === 'string' &&
        Object.values(IssueStatus).includes(issue.status)
    );
  }

  migrateProject(project: JProject): JProject {
    const issues = Array.isArray(project.issues) ? project.issues : [];
    const byStatus = new Map<IssueStatus, JIssue[]>();

    Object.values(IssueStatus).forEach((status) => byStatus.set(status, []));

    const normalized: JIssue[] = issues.map((issue, idx) => {
      const status = Object.values(IssueStatus).includes(issue.status)
        ? issue.status
        : IssueStatus.BACKLOG;
      const priority = Object.values(IssuePriority).includes(issue.priority)
        ? issue.priority
        : IssuePriority.MEDIUM;
      const type = Object.values(IssueType).includes(issue.type) ? issue.type : IssueType.TASK;

      const copy: JIssue = {
        ...issue,
        status,
        priority,
        type,
        listPosition: typeof issue.listPosition === 'number' ? issue.listPosition : idx + 1,
        userIds: Array.isArray(issue.userIds) ? issue.userIds : [],
        comments: Array.isArray(issue.comments) ? issue.comments : [],
        labels: Array.isArray(issue.labels) ? issue.labels : [],
        activity: Array.isArray(issue.activity) ? issue.activity : [],
        dueDate: issue.dueDate ?? null
      };
      byStatus.get(status)?.push(copy);
      return copy;
    });

    byStatus.forEach((colIssues) => {
      const sorted = RankUtil.sortByRank(colIssues);
      sorted.forEach((issue, idx) => {
        if (!issue.rank) {
          issue.rank = RankUtil.initialRank(idx);
        }
        issue.listPosition = idx + 1;
      });
    });

    return {
      ...project,
      category: project.category || ProjectCategory.SOFTWARE,
      issues: normalized,
      users: Array.isArray(project.users) ? project.users : [],
      wipLimits: project.wipLimits || {}
    };
  }

  loadPreferences(): BoardPreferences {
    const storage = this._getStorage();
    if (!storage) {
      return { ...DEFAULT_PREFS };
    }
    try {
      const raw = storage.getItem(PREFS_STORAGE_KEY);
      if (!raw) {
        return { ...DEFAULT_PREFS };
      }
      const parsed = JSON.parse(raw) as Partial<BoardPreferences>;
      return {
        density: parsed.density === 'compact' ? 'compact' : 'comfortable',
        swimlane:
          parsed.swimlane === 'assignee' || parsed.swimlane === 'priority'
            ? parsed.swimlane
            : 'none',
        collapsedLanes: Array.isArray(parsed.collapsedLanes) ? parsed.collapsedLanes : [],
        savedViews: Array.isArray(parsed.savedViews) ? parsed.savedViews : [],
        coachMarksDismissed: Boolean(parsed.coachMarksDismissed),
        theme:
          parsed.theme === 'dark' || parsed.theme === 'system' || parsed.theme === 'light'
            ? parsed.theme
            : 'light'
      };
    } catch {
      return { ...DEFAULT_PREFS };
    }
  }

  savePreferences(prefs: BoardPreferences): void {
    const storage = this._getStorage();
    if (!storage) {
      return;
    }
    try {
      storage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }

  getDraft(key: string): string | null {
    const drafts = this._readDrafts();
    return typeof drafts[key] === 'string' ? drafts[key] : null;
  }

  setDraft(key: string, value: string): void {
    const storage = this._getStorage();
    if (!storage) {
      return;
    }
    const drafts = this._readDrafts();
    if (!value || value === '<p></p>' || value === '<p><br></p>') {
      delete drafts[key];
    } else {
      drafts[key] = value;
    }
    try {
      storage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(drafts));
    } catch {
      // Ignore quota exceeded
    }
  }

  clearDraft(key: string): void {
    const storage = this._getStorage();
    if (!storage) {
      return;
    }
    const drafts = this._readDrafts();
    if (key in drafts) {
      delete drafts[key];
      try {
        storage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(drafts));
      } catch {
        // Ignore quota exceeded
      }
    }
  }

  private _readDrafts(): Record<string, string> {
    const storage = this._getStorage();
    if (!storage) {
      return {};
    }
    try {
      const raw = storage.getItem(DRAFTS_STORAGE_KEY);
      if (!raw) {
        return {};
      }
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  private _getStorage(): Storage | null {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage;
      }
    } catch {
      return null;
    }
    return null;
  }
}
