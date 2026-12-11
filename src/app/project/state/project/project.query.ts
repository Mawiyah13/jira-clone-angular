import { ProjectState, ProjectStore } from './project.store';
import { Injectable } from '@angular/core';
import { Query } from '@datorama/akita';
import { IssueStatus, JIssue } from '@trungk18/interface/issue';
import { RankUtil } from '@trungk18/project/utils/rank';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';
@Injectable({
  providedIn: 'root'
})
export class ProjectQuery extends Query<ProjectState> {
  isLoading$ = this.selectLoading();
  error$ = this.selectError();
  all$ = this.select();
  issues$ = this.select('issues');
  users$ = this.select('users');
  wipLimits$ = this.select((state) => state.wipLimits || {});

  constructor(protected store: ProjectStore) {
    super(store);
  }

  lastIssuePosition = (status: IssueStatus): number => {
    const raw = this.store.getValue();
    const issuesByStatus = raw.issues.filter((x) => x.status === status);
    return issuesByStatus.length;
  };

  nextRankForStatus = (status: IssueStatus): string => {
    const raw = this.store.getValue();
    const sorted = RankUtil.sortByRank(raw.issues.filter((x) => x.status === status));
    const last = sorted[sorted.length - 1];
    return RankUtil.between(last?.rank, null);
  };

  issueByStatusSorted$ = (status: IssueStatus): Observable<JIssue[]> =>
    this.issues$.pipe(
      map((issues) => RankUtil.sortByRank(issues.filter((x) => x.status === status)))
    );

  issueById$(issueId: string){
    return this.issues$.pipe(
      map((issues) => issues.find(x => x.id === issueId))
    );
  }
}
