import { Component, Input } from '@angular/core';

@Component({
  standalone: false,
  selector: 'm-panel-title',
  templateUrl: './panel-title.component.html'
})
export class PanelTitleComponent {
  @Input()
  title: string;
}
