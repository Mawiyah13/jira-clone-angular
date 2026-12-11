import { ChangeDetectionStrategy, Component, Input } from '@angular/core';


@Component({
    selector: 'breadcrumbs',
    templateUrl: './breadcrumbs.component.html',
    styleUrls: ['./breadcrumbs.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: []
})
export class BreadcrumbsComponent {
  @Input() items: string[] = [];
  constructor() {}

}
