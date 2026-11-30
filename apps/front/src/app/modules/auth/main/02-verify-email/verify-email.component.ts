import { Component, DestroyRef, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { timer } from 'rxjs';
import { finalize, map, take, tap } from 'rxjs/operators';
import { VERIFY_YOUR_EMAIL_ADDRESS_PAGE_TITLE } from '#common/constants/page-titles';
import { PATH_LOGIN } from '#common/constants/top';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { ToBackendResendUserEmailOutput } from '#common/types/backend/routes/users/resend-user-email/resend-user-email-output';
import type { ToBackendResendUserEmailRequest } from '#common/types/backend/routes/users/resend-user-email/resend-user-email-request';
import { UserQuery } from '#front/app/queries/user.query';
import { ApiService } from '#front/app/services/api.service';
import { AuthService } from '#front/app/services/auth.service';

@Component({
  standalone: false,
  selector: 'm-verify-email',
  templateUrl: './verify-email.component.html'
})
export class VerifyEmailComponent implements OnInit {
  pageTitle = VERIFY_YOUR_EMAIL_ADDRESS_PAGE_TITLE;

  userId: string;

  email$ = this.userQuery.select().pipe(
    tap(state => {
      this.userId = state.userId;
    }),
    map(state => {
      if (isUndefined(state.email)) {
        this.authService.logout();
      }
      return state.email;
    })
  );

  readonly isBusy = signal(false);

  readonly resendSeconds = signal(0);

  constructor(
    private destroyRef: DestroyRef,
    private userQuery: UserQuery,
    private authService: AuthService,
    private apiService: ApiService,
    private router: Router,
    private title: Title
  ) {}

  ngOnInit() {
    this.title.setTitle(this.pageTitle);

    this.authService.clearLocalStorage();
  }

  resendEmail(): void {
    if (this.isBusy() || this.resendSeconds() > 0 || isUndefined(this.userId)) {
      return;
    }

    let payload: ToBackendResendUserEmailRequest['input'] = {
      userId: this.userId
    };

    this.isBusy.set(true);

    this.apiService
      .req({
        route: 'api/ToBackendResendUserEmail',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendResendUserEmailOutput = resp.output;

          let isEmailVerified = output.isEmailVerified;

          if (isEmailVerified === true) {
            this.router.navigate([PATH_LOGIN]);
          } else {
            this.startTimer();
          }
        }),
        take(1),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isBusy.set(false))
      )
      .subscribe();
  }

  private startTimer(): void {
    this.resendSeconds.set(5);

    timer(1000, 1000)
      .pipe(take(5), takeUntilDestroyed(this.destroyRef))
      .subscribe(index => this.resendSeconds.set(4 - index));
  }
}
