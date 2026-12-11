import { ChangeDetectionStrategy, Component, OnInit, Optional } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { AuthQuery } from '@trungk18/project/auth/auth.query';
import { ProjectOverlayService } from '@trungk18/project/services/project-overlay.service';
import { BoardPrefsService } from '@trungk18/project/services/board-prefs.service';
import { ThemePreference } from '@trungk18/project/services/local-storage-persistence.service';
import { ButtonComponent } from '../../../../jira-control/button/button.component';
import { NzPopoverDirective } from 'ng-zorro-antd/popover';
import { AvatarComponent } from '../../../../jira-control/avatar/avatar.component';
import { NzIconDirective } from 'ng-zorro-antd/icon';
import { NzTooltipDirective } from 'ng-zorro-antd/tooltip';

@Component({
  selector: 'app-navbar-left',
  templateUrl: './navbar-left.component.html',
  styleUrls: ['./navbar-left.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NzTooltipDirective, NzIconDirective, AvatarComponent, NzPopoverDirective, ButtonComponent, AsyncPipe]
})
export class NavbarLeftComponent implements OnInit {
  items: NavItem[];

  constructor(
    public authQuery: AuthQuery,
    @Optional() private _overlay?: ProjectOverlayService,
    @Optional() public prefs?: BoardPrefsService
  ) {}

  ngOnInit(): void {
    this.items = [
      new NavItem(
        'search',
        'Search issues (/)',
        this.openSearchDrawler.bind(this),
        () => void this._overlay?.preloadSearchDrawer()
      ),
      new NavItem(
        'plus',
        'Create issue (C)',
        this.openCreateIssueModal.bind(this),
        () => void this._overlay?.preloadCreateModal()
      )
    ];
  }

  openCommandPalette(): void {
    void this._overlay?.openCommandPalette();
  }

  openShortcutsModal(): void {
    void this._overlay?.openShortcutsModal();
  }

  cycleTheme(): void {
    this.prefs?.cycleTheme();
  }

  themeIcon(theme?: ThemePreference | null): string {
    if (theme === 'dark') {
      return '🌙';
    }
    if (theme === 'system') {
      return '◐';
    }
    return '☀';
  }

  openCreateIssueModal(): void {
    void this._overlay?.openCreateIssueModal();
  }

  openSearchDrawler(): void {
    void this._overlay?.openSearchDrawer();
  }
}

class NavItem {
  constructor(
    public icon: string,
    public tooltip: string,
    public handler: Handler,
    public preload?: Handler
  ) {}
}

type Handler = () => void;
