import { Component, Input } from '@angular/core';
import { type FormControl, ReactiveFormsModule } from '@angular/forms';
import { SubmittedFieldDirective } from '../../shared/validation/submitted-field.directive';
import { AuthValidationComponent } from '../auth-validation/auth-validation.component';

@Component({
  selector: 'm-auth-field',
  imports: [ReactiveFormsModule, AuthValidationComponent],
  templateUrl: './auth-field.component.html'
})
export class AuthFieldComponent extends SubmittedFieldDirective<
  FormControl<string>
> {
  @Input({ required: true }) fieldId: string;

  @Input({ required: true }) label: string;

  @Input({ required: true }) autocomplete:
    | 'email'
    | 'current-password'
    | 'new-password';

  @Input() isEntry = false;
}
