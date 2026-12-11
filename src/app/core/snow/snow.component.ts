import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'j-snow',
  templateUrl: './snow.component.html',
  styleUrls: ['./snow.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SnowComponent {
  readonly flakes = Array.from({ length: 24 }, (_, i) => i);
}
