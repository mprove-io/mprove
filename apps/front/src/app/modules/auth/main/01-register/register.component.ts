import { Component, DestroyRef, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  type FormControl,
  type FormGroup,
  Validators
} from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { finalize, take, tap } from 'rxjs/operators';
import { SIGN_UP_PAGE_TITLE } from '#common/constants/page-titles';
import { PATH_VERIFY_EMAIL } from '#common/constants/top';
import type { ToBackendCheckSignUpOutput } from '#common/types/backend/routes/check/check-sign-up/check-sign-up-output';
import type { ToBackendRegisterUserOutput } from '#common/types/backend/routes/users/register-user/register-user-output';
import type { ToBackendRegisterUserRequest } from '#common/types/backend/routes/users/register-user/register-user-request';
import { UserQuery } from '#front/app/queries/user.query';
import { ApiService } from '#front/app/services/api.service';

@Component({
  standalone: false,
  selector: 'm-register',
  templateUrl: './register.component.html'
})
export class RegisterComponent implements OnInit {
  pageTitle = SIGN_UP_PAGE_TITLE;

  registerForm: FormGroup<{
    email: FormControl<string>;
    password: FormControl<string>;
  }> = this.fb.group({
    email: this.fb.control<string>('', [
      Validators.required,
      Validators.email,
      Validators.maxLength(255)
    ]),
    password: this.fb.control<string>('', [
      Validators.required,
      Validators.minLength(6),
      Validators.maxLength(255)
    ])
  });

  readonly isRegisterOnlyInvitedUsers = signal(false);

  readonly isCheckingSignUp = signal(true);

  readonly isBusy = signal(false);

  constructor(
    private destroyRef: DestroyRef,
    private fb: FormBuilder,
    private apiService: ApiService,
    private router: Router,
    private userQuery: UserQuery,
    private title: Title
  ) {}

  ngOnInit() {
    this.title.setTitle(this.pageTitle);

    this.apiService
      .req({
        route: 'api/ToBackendCheckSignUp',
        payload: {}
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendCheckSignUpOutput = resp.output;

          this.isRegisterOnlyInvitedUsers.set(
            output.isRegisterOnlyInvitedUsers
          );
        }),
        take(1),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isCheckingSignUp.set(false))
      )
      .subscribe();
  }

  register(): void {
    if (this.isBusy()) {
      return;
    }

    this.registerForm.markAllAsTouched();

    if (!this.registerForm.valid) {
      return;
    }

    let payload: ToBackendRegisterUserRequest['input'] = {
      email: this.registerForm.value.email,
      password: this.registerForm.value.password
    };

    this.isBusy.set(true);

    this.apiService
      .req({
        route: 'api/ToBackendRegisterUser',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendRegisterUserOutput = resp.output;

          let user = output.user;

          this.userQuery.update(user);

          this.router.navigate([PATH_VERIFY_EMAIL]);
        }),
        take(1),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isBusy.set(false))
      )
      .subscribe();
  }
}
