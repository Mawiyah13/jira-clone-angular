import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { UntypedFormControl, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import { FilterQuery } from '@trungk18/project/state/filter/filter.query';
import { FilterService } from '@trungk18/project/state/filter/filter.service';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { ProjectQuery } from '@trungk18/project/state/project/project.query';
import { JUser } from '@trungk18/interface/user';
import { ButtonComponent } from '../../../../jira-control/button/button.component';
import { AvatarComponent } from '../../../../jira-control/avatar/avatar.component';
import { NzTooltipDirective } from 'ng-zorro-antd/tooltip';
import { AsyncPipe } from '@angular/common';
import { InputComponent } from '../../../../jira-control/input/input.component';
import { SvgIconComponent } from '../../../../jira-control/svg-icon/svg-icon.component';
import { BottomSheetService } from '../../../../jira-control/bottom-sheet/bottom-sheet.service';

@Component({
  selector: 'board-filter',
  templateUrl: './board-filter.component.html',
  styleUrls: ['./board-filter.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    FormsModule,
    InputComponent,
    NzTooltipDirective,
    AvatarComponent,
    ButtonComponent,
    SvgIconComponent,
    AsyncPipe
  ]
})
@UntilDestroy()
export class BoardFilterComponent implements OnInit {
  @ViewChild('filtersSheetTmpl') filtersSheetTmpl!: TemplateRef<unknown>;

  searchControl: UntypedFormControl = new UntypedFormControl('');
  userIds: string[] = [];
  onlyMyIssue = false;
  ignoreResolved = false;
  users: JUser[] = [];

  constructor(
    public projectQuery: ProjectQuery,
    public filterQuery: FilterQuery,
    public filterService: FilterService,
    private _bottomSheet: BottomSheetService,
    private _cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.searchControl.valueChanges
      .pipe(debounceTime(100), distinctUntilChanged(), untilDestroyed(this))
      .subscribe((term) => {
        this.filterService.updateSearchTerm(term);
      });

    this.filterQuery.all$.pipe(untilDestroyed(this)).subscribe((filter) => {
      this.userIds = filter.userIds;
      this.onlyMyIssue = filter.onlyMyIssue;
      this.ignoreResolved = filter.ignoreResolved;
      this._cdr.markForCheck();
    });

    this.projectQuery.users$.pipe(untilDestroyed(this)).subscribe((users) => {
      this.users = users;
      this._cdr.markForCheck();
    });
  }

  get activeFilterCount(): number {
    return (
      this.userIds.length +
      (this.onlyMyIssue ? 1 : 0) +
      (this.ignoreResolved ? 1 : 0)
    );
  }

  get selectedUsers(): JUser[] {
    return this.users.filter((u) => this.userIds.includes(u.id));
  }

  isUserSelected(user: JUser): boolean {
    return this.userIds.includes(user.id);
  }

  ignoreResolvedChanged(): void {
    this.filterService.toggleIgnoreResolve();
  }

  onlyMyIssueChanged(): void {
    this.filterService.toggleOnlyMyIssue();
  }

  userChanged(user: JUser): void {
    this.filterService.toggleUserId(user.id);
  }

  resetAll(): void {
    this.searchControl.setValue('');
    this.filterService.resetAll();
  }

  openFiltersSheet(): void {
    this._bottomSheet.openTemplate({
      title: 'Filter issues',
      template: this.filtersSheetTmpl
    });
  }

  closeFiltersSheet(): void {
    this._bottomSheet.close();
  }
}
