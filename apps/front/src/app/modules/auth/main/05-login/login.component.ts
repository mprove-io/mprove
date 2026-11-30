import { Component, DestroyRef, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  type FormControl,
  type FormGroup,
  Validators
} from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize, take, tap } from 'rxjs/operators';
import { LOG_IN_PAGE_TITLE } from '#common/constants/page-titles';
import {
  PATH_FORGOT_PASSWORD,
  PATH_LOGIN_SUCCESS,
  PATH_VERIFY_EMAIL,
  RESTRICTED_USER_EMAIL
} from '#common/constants/top';
import { LOCAL_STORAGE_TOKEN } from '#common/constants/top-front';
import { isDefined } from '#common/functions/is-defined/is-defined';
import type { ToBackendLoginUserOutput } from '#common/types/backend/routes/users/login-user/login-user-output';
import type { ToBackendLoginUserRequest } from '#common/types/backend/routes/users/login-user/login-user-request';
import { UserQuery } from '#front/app/queries/user.query';
import { ApiService } from '#front/app/services/api.service';

@Component({
  standalone: false,
  selector: 'm-login',
  templateUrl: './login.component.html'
})
export class LoginComponent implements OnInit {
  pageTitle = LOG_IN_PAGE_TITLE;

  loginForm: FormGroup<{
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

  readonly isBusy = signal(false);

  readonly forgotPasswordLink: string = `/${PATH_FORGOT_PASSWORD}`;

  constructor(
    private destroyRef: DestroyRef,
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private apiService: ApiService,
    private router: Router,
    private userQuery: UserQuery,
    private title: Title
  ) {}

  ngOnInit() {
    this.title.setTitle(this.pageTitle);

    this.userQuery.reset();

    let email = this.route.snapshot.queryParamMap.get('email');
    let password = this.route.snapshot.queryParamMap.get('password');

    if (email === RESTRICTED_USER_EMAIL && isDefined(password)) {
      this.loginForm.controls['email'].setValue(email);
      this.loginForm.controls['password'].setValue(password);
      this.login();
    }
  }

  login(): void {
    if (this.isBusy()) {
      return;
    }

    this.loginForm.markAllAsTouched();

    if (!this.loginForm.valid) {
      return;
    }

    let payload: ToBackendLoginUserRequest['input'] = {
      email: this.loginForm.value.email,
      password: this.loginForm.value.password
    };

    this.isBusy.set(true);

    this.apiService
      .req({
        route: 'api/ToBackendLoginUser',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendLoginUserOutput = resp.output;

          let user = output.user;
          let token = output.token;

          this.userQuery.update(user);

          if (user.isEmailVerified === true) {
            localStorage.setItem(LOCAL_STORAGE_TOKEN, token);
            this.router.navigate([PATH_LOGIN_SUCCESS]);
          } else {
            this.router.navigate([PATH_VERIFY_EMAIL]);
          }
        }),
        take(1),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isBusy.set(false))
      )
      .subscribe();
  }
}
