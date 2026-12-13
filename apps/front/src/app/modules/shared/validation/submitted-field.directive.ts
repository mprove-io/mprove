import {
  Directive,
  Input,
  inject,
  type OnChanges,
  type OnDestroy,
  signal
} from '@angular/core';
import {
  type AbstractControl,
  ControlContainer,
  FormGroupDirective,
  NgForm
} from '@angular/forms';
import { distinctUntilChanged, Subscription, startWith } from 'rxjs';
import { ValidationScopeDirective } from './validation-scope.directive';

@Directive({
  selector: '[mSubmittedField]',
  exportAs: 'mSubmittedField'
})
export class SubmittedFieldDirective<
  T extends AbstractControl = AbstractControl
> implements OnChanges, OnDestroy
{
  @Input({ required: true }) control: T;

  readonly isErrorShown = signal(false);

  private readonly scope = inject(ValidationScopeDirective, { optional: true });

  private readonly form = inject(ControlContainer, { optional: true });

  private subscription = new Subscription();

  ngOnChanges(): void {
    this.subscription.unsubscribe();

    this.subscription = new Subscription();

    this.isErrorShown.set(false);

    if (this.scope && !(this.form instanceof NgForm)) {
      this.subscription.add(
        this.scope.attempts.subscribe(isAttempted => {
          this.isErrorShown.set(isAttempted && this.control.invalid);
        })
      );
    } else if (
      this.form instanceof FormGroupDirective ||
      this.form instanceof NgForm
    ) {
      this.subscription.add(
        this.form.ngSubmit.subscribe(() => {
          this.isErrorShown.set(this.control.invalid);
        })
      );
    }

    this.subscription.add(
      this.control.valueChanges
        .pipe(startWith(this.control.value), distinctUntilChanged())
        .subscribe(() => {
          this.isErrorShown.set(false);
        })
    );
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }
}
