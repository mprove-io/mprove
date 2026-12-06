import { Directive } from '@angular/core';

@Directive({
  selector: '[mValidationScope]',
  exportAs: 'mValidationScope',
  host: {
    '[class.validation-attempted]': 'isValidationAttempted'
  }
})
export class ValidationScopeDirective {
  isValidationAttempted = false;

  show(): void {
    this.isValidationAttempted = true;
  }
}
