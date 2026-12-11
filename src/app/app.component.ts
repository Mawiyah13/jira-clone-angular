import { Component, ViewEncapsulation, AfterViewInit, ChangeDetectorRef, Optional, OnInit } from '@angular/core';
import { Router, NavigationEnd, RouterOutlet } from '@angular/router';
import { AsyncPipe } from '@angular/common';
import { environment } from '../environments/environment';
import { ProjectQuery } from './project/state/project/project.query';
import { ProjectService } from './project/state/project/project.service';
import { GoogleAnalyticsService } from './core/services/google-analytics.service';
import { SwUpdateService } from './core/services/sw-update.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  encapsulation: ViewEncapsulation.None,
  imports: [RouterOutlet, AsyncPipe]
})
export class AppComponent implements OnInit, AfterViewInit {
  constructor(
    public router: Router,
    public projectQuery: ProjectQuery,
    private _cdr: ChangeDetectorRef,
    private _projectService: ProjectService,
    private _googleAnalytics: GoogleAnalyticsService,
    @Optional() public swUpdate?: SwUpdateService
  ) {
    this._projectService.setLoading(false);

    if (environment.production) {
      this.router.events.subscribe(this.handleGoogleAnalytics);
    }
  }

  ngOnInit(): void {
    this.swUpdate?.register();
  }

  handleGoogleAnalytics = (event: any): void => {
    if (event instanceof NavigationEnd) {
      this._googleAnalytics.sendPageView(event.urlAfterRedirects);
    }
  };

  ngAfterViewInit(): void {
    this._cdr.detectChanges();
  }
}
