import { Component, Input } from '@angular/core';
import type { AbstractControl } from '@angular/forms';
import { ValidationService } from '#front/app/services/validation.service';

@Component({
  selector: 'm-auth-validation',
  template: `<div class="auth-error" [id]="messageId" aria-live="polite">{{
    message
  }}</div>`
})
export class AuthValidationComponent {
  @Input({ required: true }) control: AbstractControl;

  @Input({ required: true }) messageId: string;

  @Input() label?: string;

  @Input() isShown = true;

  get message(): string {
    if (!this.isShown || !this.control.invalid) {
      return '';
    }

    let errorKey: string = Object.keys(this.control.errors ?? {})[0];

    if (!errorKey) {
      return '';
    }

    let errorMessage: string =
      ValidationService.getValidatorErrorMessage(
        errorKey,
        this.control.errors[errorKey]
      ) ?? '';

    let message: string =
      this.label && errorMessage
        ? `${this.label}: ${errorMessage.charAt(0).toLowerCase()}${errorMessage.slice(1)}`
        : errorMessage;

    return message;
  }
}
