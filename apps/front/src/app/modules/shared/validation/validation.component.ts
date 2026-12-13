import { Component } from '@angular/core';
import { ValidationService } from '#front/app/services/validation.service';
import { SubmittedFieldDirective } from './submitted-field.directive';

@Component({
  standalone: false,
  selector: 'm-validation',
  templateUrl: './validation.component.html'
})
export class ValidationComponent extends SubmittedFieldDirective {
  get errorMessage() {
    let errorKeys = Object.keys(this.control.errors || {});

    let firstKey = errorKeys[0];

    if (firstKey) {
      return ValidationService.getValidatorErrorMessage(
        firstKey,
        this.control.errors[firstKey]
      );
    }
    return null;
  }
}
