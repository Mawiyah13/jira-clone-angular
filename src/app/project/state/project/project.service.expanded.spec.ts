import { IssuePriority, IssueStatus, IssueType } from '@trungk18/interface/issue';
import { ProjectCategory } from '@trungk18/interface/project';
import { LocalStoragePersistenceService } from '@trungk18/project/services/local-storage-persistence.service';
import { ProjectService } from './project.service';
import { ProjectStore } from './project.store';

describe('ProjectService client-side workflows', () => {
  let store: ProjectStore;
  let persistence: LocalStoragePersistenceService;
  let service: ProjectService;

  beforeEach(() => {
    localStorage.clear();
    store = new ProjectStore();
    persistence = new LocalStoragePersistenceService();
    const httpMock: any = { get: vi.fn() };
    const toastMock: any = { show: vi.fn() };
    service = new ProjectService(httpMock, store, persistence, toastMock);
    store.update({
      id: 'p1',
      name: 'Test Board',
      url: '',
      description: '',
      category: ProjectCategory.SOFTWARE,
      createdAt: '2026-01-01',
      updateAt: '2026-01-01',
      users: [{ id: 'u1', name: 'Alex', avatarUrl: '' }],
      issues: [
        {
          id: '1',
          title: 'Initial Issue',
          type: IssueType.STORY,
          status: IssueStatus.BACKLOG,
          priority: IssuePriority.MEDIUM,
          listPosition: 1,
          rank: '00rs',
          description: '',
          estimate: 0,
          timeSpent: 0,
          timeRemaining: 0,
          createdAt: '2026-01-01',
          updatedAt: '2026-01-01',
          reporterId: 'u1',
          userIds: [],
          comments: [],
          projectId: 'p1'
        }
      ]
    });
  });

  it('quick-creates, updates with activity log, and supports undo/redo', () => {
    const created = service.quickCreateIssue('Quick Card', IssueStatus.SELECTED, 'u1');
    expect(store.getValue().issues.length).toBe(2);
    expect(created.status).toBe(IssueStatus.SELECTED);
    expect(created.activity?.[0]?.summary).toContain('Quick-added');

    expect(service.undo()).toBe(true);
    expect(store.getValue().issues.length).toBe(1);

    expect(service.redo()).toBe(true);
    expect(store.getValue().issues.length).toBe(2);
  });

  it('supports bulk status updates, bulk delete, WIP limits, and JSON export/import', () => {
    service.quickCreateIssue('Second Card', IssueStatus.BACKLOG, 'u1');
    const allIds = store.getValue().issues.map((i) => i.id);

    service.bulkUpdateIssues(allIds, { status: IssueStatus.DONE }, 'Move all to Done');
    expect(store.getValue().issues.every((i) => i.status === IssueStatus.DONE)).toBe(true);

    service.setWipLimit(IssueStatus.DONE, 1);
    expect(store.getValue().wipLimits?.[IssueStatus.DONE]).toBe(1);

    const json = service.exportProjectJson();
    service.bulkDeleteIssues([allIds[0]]);
    expect(store.getValue().issues.length).toBe(1);

    const importRes = service.importProjectJson(json);
    expect(importRes.ok).toBe(true);
    expect(store.getValue().issues.length).toBe(2);

    const badRes = service.importProjectJson('{"bad":true}');
    expect(badRes.ok).toBe(false);
  });
});
