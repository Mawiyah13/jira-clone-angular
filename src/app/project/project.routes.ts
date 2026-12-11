import { Routes } from '@angular/router';
import { importProvidersFrom } from '@angular/core';
import { provideNzIconsPatch } from 'ng-zorro-antd/icon';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NZ_JIRA_ICONS } from './config/icons';
import { ProjectComponent } from './project.component';
import { BoardComponent } from './pages/board/board.component';
import { ProjectConst } from './config/const';
import { ProjectOverlayService } from './services/project-overlay.service';
import { KeyboardShortcutsService } from './services/keyboard-shortcuts.service';

export const PROJECT_ROUTES: Routes = [
  {
    path: '',
    component: ProjectComponent,
    providers: [
      ProjectOverlayService,
      KeyboardShortcutsService,
      provideNzIconsPatch(NZ_JIRA_ICONS),
      importProvidersFrom(
        NzDrawerModule,
        NzModalModule
      )
    ],
    children: [
      {
        path: 'board',
        component: BoardComponent
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./pages/settings/settings.component').then((m) => m.SettingsComponent)
      },
      {
        path: `issue/:${ProjectConst.IssueId}`,
        loadComponent: () =>
          import('./pages/full-issue-detail/full-issue-detail.component').then(
            (m) => m.FullIssueDetailComponent
          )
      },
      {
        path: '',
        redirectTo: 'board',
        pathMatch: 'full'
      },
      {
        path: '**',
        loadComponent: () =>
          import('./components/not-found/not-found.component').then((m) => m.NotFoundComponent)
      }
    ]
  }
];
