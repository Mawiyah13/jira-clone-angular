import { NgZone } from '@angular/core';
import { UndoToastService } from './undo-toast.service';

describe('UndoToastService', () => {
  let service: UndoToastService;
  const mockZone = { run: (fn: () => void) => fn() } as NgZone;

  beforeEach(() => {
    vi.useFakeTimers();
    service = new UndoToastService(mockZone);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('emits toast message, triggers action callback, and auto-dismisses', () => {
    const spy = vi.fn();
    let current: unknown = null;
    service.toast$.subscribe((t) => (current = t));

    service.show('Moved Task-1', { actionLabel: 'Undo', onAction: spy, durationMs: 5000 });
    expect((current as { message: string }).message).toBe('Moved Task-1');

    service.triggerAction();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(current).toBeNull();

    service.show('Second toast', { durationMs: 4000 });
    vi.advanceTimersByTime(4100);
    expect(current).toBeNull();
  });
});
