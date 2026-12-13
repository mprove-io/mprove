import { Directive } from '@angular/core';
import { Subject } from 'rxjs';

@Directive({
  selector: '[mValidationScope]',
  exportAs: 'mValidationScope'
})
export class ValidationScopeDirective {
  readonly attempts = new Subject<boolean>();

  show(): void {
    this.attempts.next(true);
  }

  reset(): void {
    this.attempts.next(false);
  }
}
