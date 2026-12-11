import { IssuePriority, IssueStatus, IssueType } from '@trungk18/interface/issue';
import { JProject, ProjectCategory } from '@trungk18/interface/project';
import { LocalStoragePersistenceService } from './local-storage-persistence.service';

describe('LocalStoragePersistenceService', () => {
  let service: LocalStoragePersistenceService;

  beforeEach(() => {
    localStorage.clear();
    service = new LocalStoragePersistenceService();
  });

  it('migrates legacy pre-change localStorage snapshot cleanly', () => {
    const legacySnapshot: JProject = {
      id: 'proj-1',
      name: 'Legacy Board',
      url: 'https://example.com',
      description: 'Pre-change data',
      category: ProjectCategory.SOFTWARE,
      createdAt: '2020-01-01',
      updateAt: '2020-01-01',
      users: [{ id: 'u1', name: 'Alice', avatarUrl: '' }],
      issues: [
        {
          id: '101',
          title: 'Pre-change task',
          type: IssueType.TASK,
          status: IssueStatus.BACKLOG,
          priority: IssuePriority.MEDIUM,
          listPosition: 2,
          description: '',
          estimate: 0,
          timeSpent: 0,
          timeRemaining: 0,
          createdAt: '2020-01-01',
          updatedAt: '2020-01-01',
          reporterId: 'u1',
          userIds: [],
          comments: [],
          projectId: 'proj-1'
        }
      ]
    };
    localStorage.setItem('project', JSON.stringify(legacySnapshot));

    const loaded = service.loadProjectSnapshot();
    expect(loaded).not.toBeNull();
    expect(loaded?.name).toBe('Legacy Board');
    expect(loaded?.issues[0].rank).toBeTruthy();
    expect(loaded?.issues[0].listPosition).toBe(1);
    expect(loaded?.issues[0].labels).toEqual([]);
    expect(localStorage.getItem('jira_clone_project_v1')).toBeTruthy();
  });

  it('rejects malformed project snapshots', () => {
    expect(service.isValidProject(null)).toBe(false);
    expect(service.isValidProject({ id: 'x', name: 'y' })).toBe(false);
    expect(
      service.isValidProject({
        id: 'p1',
        name: 'Valid',
        issues: [{ id: '1', title: 'Ok', status: IssueStatus.DONE }],
        users: []
      })
    ).toBe(true);
  });

  it('persists and clears drafts and preferences', () => {
    service.setDraft('comment:101', 'Draft reply');
    expect(service.getDraft('comment:101')).toBe('Draft reply');
    service.clearDraft('comment:101');
    expect(service.getDraft('comment:101')).toBeNull();

    const prefs = service.loadPreferences();
    expect(prefs.theme).toBe('light');
    service.savePreferences({ ...prefs, theme: 'dark', density: 'compact' });
    const reloaded = service.loadPreferences();
    expect(reloaded.theme).toBe('dark');
    expect(reloaded.density).toBe('compact');
  });
});
