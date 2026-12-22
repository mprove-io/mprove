import {
  Component,
  computed,
  type InputSignal,
  input,
  type Signal
} from '@angular/core';
import { LoadingSpinnerComponent } from '../loading-spinner/loading-spinner.component';
import type { QueryAction } from './query-action';

@Component({
  selector: 'button[m-query-action]',
  imports: [LoadingSpinnerComponent],
  host: {
    type: 'button',
    class:
      'text-m0 rounded-m-md flex h-12 w-24 shrink-0 items-center justify-center text-base font-medium',
    '[class]': `isDisabled() && !action().pending() ? 'bg-s400' : 'bg-m600'`,
    '[class.cursor-default]': 'isDisabled()',
    '[class.cursor-pointer]': '!isDisabled()',
    '[disabled]': 'isDisabled()',
    '[attr.aria-busy]': '!!action().pending()',
    '[attr.aria-label]': 'isCancel() ? "Cancel" : "Run"',
    '[attr.data-cy]': 'testId() + (isCancel() ? "CancelButton" : "RunButton")'
  },
  template: `
    @if (action().pending()) {
      <m-loading-spinner></m-loading-spinner>
    } @else {
      {{ isCancel() ? 'Cancel' : 'Run' }}
    }
  `
})
export class QueryActionComponent {
  readonly action: InputSignal<QueryAction> = input.required<QueryAction>();

  readonly testId: InputSignal<string> = input.required<string>();

  readonly isCancelAvailable: InputSignal<boolean> = input(false);

  readonly isInvalid: InputSignal<boolean> = input(false);

  readonly isCancel: Signal<boolean> = computed(
    () => this.action().pending()?.isCancel ?? this.isCancelAvailable()
  );

  readonly isDisabled: Signal<boolean> = computed(
    () => !!this.action().pending() || (!this.isCancel() && this.isInvalid())
  );
}
