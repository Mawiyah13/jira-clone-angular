import { FilterService } from './filter.service';
import { FilterStore } from './filter.store';

describe('FilterService', () => {
  let store: FilterStore;
  let service: FilterService;

  beforeEach(() => {
    store = new FilterStore();
    service = new FilterService(store);
  });

  it('updates searchTerm, userIds, quick flags, and resets cleanly', () => {
    service.updateSearchTerm('auth');
    service.toggleUserId('u1');
    service.toggleUserId('u2');
    service.toggleUserId('u1');
    service.toggleOnlyMyIssue();
    service.toggleIgnoreResolve();

    const active = store.getValue();
    expect(active.searchTerm).toBe('auth');
    expect(active.userIds).toEqual(['u2']);
    expect(active.onlyMyIssue).toBe(true);
    expect(active.ignoreResolved).toBe(true);

    service.resetAll();
    expect(store.getValue()).toEqual({
      searchTerm: '',
      userIds: [],
      onlyMyIssue: false,
      ignoreResolved: false
    });
  });
});
