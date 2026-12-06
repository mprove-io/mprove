import { Component, Input, inject } from '@angular/core';
import {
  type FormControl,
  FormGroupDirective,
  ReactiveFormsModule
} from '@angular/forms';
import { AuthValidationComponent } from '../auth-validation/auth-validation.component';

@Component({
  selector: 'm-auth-field',
  imports: [ReactiveFormsModule, AuthValidationComponent],
  templateUrl: './auth-field.component.html'
})
export class AuthFieldComponent {
  @Input({ required: true }) control: FormControl<string>;

  @Input({ required: true }) fieldId: string;

  @Input({ required: true }) label: string;

  @Input({ required: true }) autocomplete:
    | 'email'
    | 'current-password'
    | 'new-password';

  @Input() isEntry = false;

  protected readonly form = inject(FormGroupDirective);
}
