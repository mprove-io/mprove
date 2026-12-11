import { Component, input } from '@angular/core';

@Component({
  standalone: false,
  selector: 'm-lightning-icon',
  templateUrl: 'lightning-icon.component.html'
})
export class LightningIconComponent {
  readonly isFilled = input(false);
}
