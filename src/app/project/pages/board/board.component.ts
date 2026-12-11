import { ChangeDetectionStrategy, Component, Optional } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { GoogleAnalyticsService } from '@trungk18/core/services/google-analytics.service';
import { BoardPrefsService } from '@trungk18/project/services/board-prefs.service';
import { ProjectOverlayService } from '@trungk18/project/services/project-overlay.service';
import { BoardDndComponent } from '../../components/board/board-dnd/board-dnd.component';
import { BoardFilterComponent } from '../../components/board/board-filter/board-filter.component';
import { NzIconDirective } from 'ng-zorro-antd/icon';
import { ButtonComponent } from '../../../jira-control/button/button.component';
import { BreadcrumbsComponent } from '../../../jira-control/breadcrumbs/breadcrumbs.component';

@Component({
    selector: 'board',
    templateUrl: './board.component.html',
    styleUrls: ['./board.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [AsyncPipe, BreadcrumbsComponent, ButtonComponent, NzIconDirective, BoardFilterComponent, BoardDndComponent]
})
export class BoardComponent {
  breadcrumbs: string[] = ['Projects', 'Angular Jira Clone', 'Kanban Board'];

  constructor(
    private _googleAnalytics: GoogleAnalyticsService,
    @Optional() public prefs?: BoardPrefsService,
    @Optional() private _overlay?: ProjectOverlayService
  ) {}

  dismissCoachMarks(): void {
    this.prefs?.dismissCoachMarks();
  }

  openShortcutsModal(): void {
    void this._overlay?.openShortcutsModal();
  }

  sendTwitterEventButton() {
    this._googleAnalytics.sendEvent('Share Twitter', 'button');
  }
}
