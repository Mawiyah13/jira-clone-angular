import { Component, ElementRef, HostListener, OnDestroy, OnInit, Optional, ViewChild } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { A11yModule } from '@angular/cdk/a11y';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import { filter } from 'rxjs/operators';
import { ProjectOverlayService } from './services/project-overlay.service';
import { KeyboardShortcutsService } from './services/keyboard-shortcuts.service';
import { UrlSyncService } from './services/url-sync.service';
import { BoardPrefsService } from './services/board-prefs.service';
import { ThemePreference } from './services/local-storage-persistence.service';
import { NzIconDirective } from 'ng-zorro-antd/icon';
import { LoginPayload } from '@trungk18/project/auth/loginPayload';
import { SideBarLinks } from '@trungk18/project/config/sidebar';
import { SideBarLink } from '@trungk18/interface/ui-model/nav-link';
import { ProjectService } from './state/project/project.service';
import { ProjectQuery } from './state/project/project.query';
import { AuthService } from './auth/auth.service';
import { AuthQuery } from './auth/auth.query';
import { SvgDefinitionsComponent } from '../jira-control/svg-definitions/svg-definitions.component';
import { SvgIconComponent } from '../jira-control/svg-icon/svg-icon.component';
import { AvatarComponent } from '../jira-control/avatar/avatar.component';
import { UndoToastComponent } from '../jira-control/undo-toast/undo-toast.component';
import { NavigationComponent } from './components/navigation/navigation/navigation.component';

@Component({
  selector: 'app-project',
  templateUrl: './project.component.html',
  styleUrls: ['./project.component.scss'],
  imports: [
    AsyncPipe,
    A11yModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    NzIconDirective,
    NavigationComponent,
    SvgDefinitionsComponent,
    SvgIconComponent,
    AvatarComponent,
    UndoToastComponent
  ]
})
@UntilDestroy()
export class ProjectComponent implements OnInit, OnDestroy {
  @ViewChild('menuTrigger') menuTrigger?: ElementRef<HTMLButtonElement>;

  expanded: boolean;
  mobileDrawerOpen = false;
  sideBarLinks: SideBarLink[] = SideBarLinks;

  constructor(
    private _projectService: ProjectService,
    private _authService: AuthService,
    @Optional() public projectQuery?: ProjectQuery,
    @Optional() public authQuery?: AuthQuery,
    @Optional() private _overlay?: ProjectOverlayService,
    @Optional() private _router?: Router,
    @Optional() private _shortcuts?: KeyboardShortcutsService,
    @Optional() private _urlSync?: UrlSyncService,
    @Optional() public prefs?: BoardPrefsService
  ) {
    this.expanded = typeof window !== 'undefined' ? window.innerWidth >= 1024 : true;
  }

  ngOnInit(): void {
    this._authService.login(new LoginPayload());
    this._projectService.getProject();
    this.handleResize();
    this._urlSync?.init((issueId) => void this._overlay?.openIssueModal(issueId));

    if (this._router) {
      this._router.events
        .pipe(
          filter((event) => event instanceof NavigationEnd),
          untilDestroyed(this)
        )
        .subscribe(() => {
          this.closeMobileDrawer(false);
        });
    }
  }

  ngOnDestroy(): void {
    this._setBodyScrollLock(false);
  }

  handleResize(): void {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return;
    }
    const desktopMatch = window.matchMedia('(min-width: 1024px)');
    this.expanded = desktopMatch.matches;
    desktopMatch.addEventListener('change', (e) => {
      this.expanded = e.matches;
    });

    const mdMatch = window.matchMedia('(min-width: 768px)');
    mdMatch.addEventListener('change', (e) => {
      if (e.matches && this.mobileDrawerOpen) {
        this.closeMobileDrawer(false);
      }
    });
  }

  manualToggle(): void {
    this.expanded = !this.expanded;
  }

  openMobileDrawer(): void {
    this.mobileDrawerOpen = true;
    this._setBodyScrollLock(true);
  }

  closeMobileDrawer(restoreFocus = true): void {
    if (!this.mobileDrawerOpen) {
      return;
    }
    this.mobileDrawerOpen = false;
    this._setBodyScrollLock(false);
    if (restoreFocus) {
      queueMicrotask(() => {
        this.menuTrigger?.nativeElement?.focus();
      });
    }
  }

  @HostListener('document:keydown', ['$event'])
  onDocumentKeydown(event: KeyboardEvent): void {
    this._shortcuts?.handleKeydown(event);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.mobileDrawerOpen) {
      this.closeMobileDrawer(true);
    }
  }

  openCommandPalette(): void {
    this.closeMobileDrawer(false);
    void this._overlay?.openCommandPalette();
  }

  openSearchDrawer(): void {
    this.closeMobileDrawer(false);
    void this._overlay?.openSearchDrawer();
  }

  openCreateIssueModal(): void {
    this.closeMobileDrawer(false);
    void this._overlay?.openCreateIssueModal();
  }

  setTheme(theme: ThemePreference): void {
    this.prefs?.setTheme(theme);
  }

  private _setBodyScrollLock(locked: boolean): void {
    if (typeof document === 'undefined') {
      return;
    }
    document.body.style.overflow = locked ? 'hidden' : '';
  }
}
