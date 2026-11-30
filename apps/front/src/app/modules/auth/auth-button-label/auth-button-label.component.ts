import { Component, Input } from '@angular/core';

@Component({
  selector: 'm-auth-button-label',
  template: `
    <span class="inline-grid min-h-[18px] max-w-full place-items-center align-top">
      <span class="[grid-area:1/1]" [class.opacity-0]="isBusy">
        <ng-content />
      </span>
      @if (isBusy) {
        <span
          class="size-[18px] animate-spin rounded-full border-2 border-current border-r-transparent [grid-area:1/1] motion-reduce:animate-none"
          aria-hidden="true"
        ></span>
      }
    </span>
  `
})
export class AuthButtonLabelComponent {
  @Input({ required: true }) isBusy: boolean;
}
