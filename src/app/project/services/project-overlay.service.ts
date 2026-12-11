import { Injectable } from '@angular/core';
import { NzDrawerService } from 'ng-zorro-antd/drawer';
import { NzModalService } from 'ng-zorro-antd/modal';
import { ProjectQuery } from '../state/project/project.query';

@Injectable()
export class ProjectOverlayService {
  private _createModalPromise?: Promise<typeof import('../components/add-issue-modal/add-issue-modal.component').AddIssueModalComponent>;
  private _issueModalPromise?: Promise<typeof import('../components/issues/issue-modal/issue-modal.component').IssueModalComponent>;
  private _searchDrawerPromise?: Promise<typeof import('../components/search/search-drawer/search-drawer.component').SearchDrawerComponent>;

  constructor(
    private _modalService: NzModalService,
    private _drawerService: NzDrawerService,
    private _projectQuery: ProjectQuery
  ) {}

  preloadCreateModal() {
    if (!this._createModalPromise) {
      this._createModalPromise = import('../components/add-issue-modal/add-issue-modal.component').then(
        (m) => m.AddIssueModalComponent
      );
    }
    return this._createModalPromise;
  }

  preloadIssueModal() {
    if (!this._issueModalPromise) {
      this._issueModalPromise = import('../components/issues/issue-modal/issue-modal.component').then(
        (m) => m.IssueModalComponent
      );
    }
    return this._issueModalPromise;
  }

  preloadSearchDrawer() {
    if (!this._searchDrawerPromise) {
      this._searchDrawerPromise = import('../components/search/search-drawer/search-drawer.component').then(
        (m) => m.SearchDrawerComponent
      );
    }
    return this._searchDrawerPromise;
  }

  preloadOnIdle(): void {
    if (typeof window === 'undefined') {
      return;
    }
    const load = () => {
      void this.preloadIssueModal();
      void this.preloadSearchDrawer();
      void this.preloadCreateModal();
    };
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void }).requestIdleCallback;
    if (ric) {
      ric(load, { timeout: 3000 });
    } else {
      setTimeout(load, 2000);
    }
  }

  async openCreateIssueModal(): Promise<void> {
    const AddIssueModalComponent = await this.preloadCreateModal();
    this._modalService.create({
      nzContent: AddIssueModalComponent,
      nzClosable: false,
      nzFooter: null,
      nzWidth: 700,
      nzWrapClassName: 'j-mobile-sheet-modal-wrap',
      nzClassName: 'j-mobile-sheet-modal'
    });
  }

  async openIssueModal(issueId: string): Promise<void> {
    const IssueModalComponent = await this.preloadIssueModal();
    this._modalService.create({
      nzContent: IssueModalComponent,
      nzWidth: 1040,
      nzClosable: false,
      nzFooter: null,
      nzWrapClassName: 'j-mobile-sheet-modal-wrap',
      nzClassName: 'j-mobile-sheet-modal',
      nzData: {
        issue$: this._projectQuery.issueById$(issueId)
      }
    });
  }

  async openSearchDrawer(): Promise<void> {
    const SearchDrawerComponent = await this.preloadSearchDrawer();
    this._drawerService.create({
      nzContent: SearchDrawerComponent,
      nzTitle: null,
      nzPlacement: 'left',
      nzClosable: false,
      nzWidth: typeof window !== 'undefined' && window.innerWidth < 640 ? '100%' : 500,
      nzWrapClassName: 'j-mobile-fullscreen-drawer'
    });
  }
}
