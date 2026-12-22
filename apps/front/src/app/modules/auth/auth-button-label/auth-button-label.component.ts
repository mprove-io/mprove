import { Component, Input } from '@angular/core';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner/loading-spinner.component';

@Component({
  selector: 'm-auth-button-label',
  imports: [LoadingSpinnerComponent],
  template: `
    <span class="relative inline-grid min-h-[18px] max-w-full place-items-center align-top">
      <span class="[grid-area:1/1]" [class.opacity-0]="isBusy">
        <ng-content />
      </span>
      @if (isBusy) {
        <m-loading-spinner
          class="absolute"
          aria-hidden="true"
        ></m-loading-spinner>
      }
    </span>
  `
})
export class AuthButtonLabelComponent {
  @Input({ required: true }) isBusy: boolean;
}
