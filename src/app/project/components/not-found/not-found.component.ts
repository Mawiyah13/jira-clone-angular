import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonComponent } from '@trungk18/jira-control/button/button.component';

@Component({
  selector: 'app-not-found',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonComponent],
  template: `
    <div class="not-found-card" role="region" aria-label="Not found">
      <div class="text-4xl font-bold text-textMedium mb-2">{{ code }}</div>
      <h1 class="text-xl font-semibold text-textDarkest m-0 mb-2">{{ heading }}</h1>
      <p class="text-sm text-textMedium m-0 mb-6 max-w-md">{{ message }}</p>
      <a routerLink="/project/board">
        <j-button className="btn-primary">Back to Kanban board</j-button>
      </a>
    </div>
  `,
  styles: [
    `
      .not-found-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: 48px 20px;
        min-height: 320px;
      }
    `
  ]
})
export class NotFoundComponent {
  @Input() code = '404';
  @Input() heading = 'Page not found';
  @Input() message = 'The page or issue you requested does not exist in this local workspace.';
}
