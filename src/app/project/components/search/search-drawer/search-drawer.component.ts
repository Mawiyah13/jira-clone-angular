import { AfterViewInit, Component, ElementRef, OnInit, Optional } from '@angular/core';
import { UntypedFormControl } from '@angular/forms';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import { JIssue } from '@trungk18/interface/issue';
import { ProjectQuery } from '@trungk18/project/state/project/project.query';
import { IssueUtil } from '@trungk18/project/utils/issue';
import { NzDrawerRef } from 'ng-zorro-antd/drawer';
import { combineLatest, Observable, of } from 'rxjs';
import { map, switchMap, debounceTime, startWith } from 'rxjs/operators';
import { NzModalService } from 'ng-zorro-antd/modal';
import { IssueModalComponent } from '../../issues/issue-modal/issue-modal.component';
import { SvgIconComponent } from '../../../../jira-control/svg-icon/svg-icon.component';
import { AccessibilityService } from '@trungk18/core/services/accessibility.service';
import { ButtonComponent } from '../../../../jira-control/button/button.component';
import { IssueResultComponent } from '../issue-result/issue-result.component';
import { AsyncPipe } from '@angular/common';
import { InputComponent } from '../../../../jira-control/input/input.component';

@Component({
    selector: 'search-drawer',
    templateUrl: './search-drawer.component.html',
    styleUrls: ['./search-drawer.component.scss'],
    imports: [InputComponent, IssueResultComponent, SvgIconComponent, ButtonComponent, AsyncPipe]
})
@UntilDestroy()
export class SearchDrawerComponent implements OnInit, AfterViewInit {
  searchControl: UntypedFormControl = new UntypedFormControl('');
  results$: Observable<JIssue[]>;
  recentIssues$: Observable<JIssue[]>;

  get hasSearchTermInput(): boolean {
    return !!this.searchControl.value;
  }

  constructor(
    private _projectQuery: ProjectQuery,
    private _drawer: NzDrawerRef,
    private _modalService: NzModalService,
    @Optional() private _el?: ElementRef<HTMLElement>,
    @Optional() private _a11y?: AccessibilityService
  ) {}

  ngAfterViewInit(): void {
    queueMicrotask(() => {
      this._a11y?.labelModalContainer(this._el?.nativeElement, 'Search issues');
    });
  }

  ngOnInit(): void {
    const search$ = this.searchControl.valueChanges.pipe(debounceTime(50), startWith(this.searchControl.value));
    this.recentIssues$ = this._projectQuery.issues$.pipe(map((issues) => issues.slice(0, 5)));
    this.results$ = combineLatest([search$, this._projectQuery.issues$]).pipe(
      untilDestroyed(this),
      switchMap(([term, issues]) => {
        const matchIssues = issues.filter((issue) => {
          const foundInTitle = IssueUtil.searchString(issue.title, term);
          const foundInDescription = IssueUtil.searchString(issue.description, term);
          return foundInTitle || foundInDescription;
        });
        return of(matchIssues);
      })
    );
  }

  closeDrawer() {
    this._drawer.close();
  }

  openIssueModal(issue: JIssue) {
    this._modalService.create({
      nzContent: IssueModalComponent,
      nzWidth: 1040,
      nzClosable: false,
      nzFooter: null,
      nzWrapClassName: 'j-mobile-sheet-modal-wrap',
      nzClassName: 'j-mobile-sheet-modal',
      nzData: {
        issue$: this._projectQuery.issueById$(issue.id)
      }
    });
    this.closeDrawer();
  }
}
