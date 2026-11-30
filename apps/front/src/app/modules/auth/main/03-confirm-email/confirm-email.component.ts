import { Component, DestroyRef, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize, take, tap } from 'rxjs/operators';
import { EMAIL_CONFIRMATION_PAGE_TITLE } from '#common/constants/page-titles';
import {
  PATH_EMAIL_CONFIRMED,
  PATH_LOGIN_SUCCESS
} from '#common/constants/top';
import { LOCAL_STORAGE_TOKEN } from '#common/constants/top-front';
import { isDefined } from '#common/functions/is-defined/is-defined';
import type { ToBackendConfirmUserEmailOutput } from '#common/types/backend/routes/users/confirm-user-email/confirm-user-email-output';
import type { ToBackendConfirmUserEmailRequest } from '#common/types/backend/routes/users/confirm-user-email/confirm-user-email-request';
import { UserQuery } from '#front/app/queries/user.query';
import { ApiService } from '#front/app/services/api.service';
import { AuthService } from '#front/app/services/auth.service';
import { MyDialogService } from '#front/app/services/my-dialog.service';

@Component({
  standalone: false,
  selector: 'm-confirm-email',
  templateUrl: './confirm-email.component.html'
})
export class ConfirmEmailComponent implements OnInit {
  pageTitle = EMAIL_CONFIRMATION_PAGE_TITLE;

  emailVerificationToken: string;

  readonly isBusy = signal(false);

  constructor(
    private destroyRef: DestroyRef,
    private route: ActivatedRoute,
    private apiService: ApiService,
    private userQuery: UserQuery,
    private authService: AuthService,
    private router: Router,
    private myDialogService: MyDialogService,
    private title: Title
  ) {}

  ngOnInit() {
    this.title.setTitle(this.pageTitle);

    this.authService.clearLocalStorage();

    this.emailVerificationToken =
      this.route.snapshot.queryParamMap.get('token');

    let payload: ToBackendConfirmUserEmailRequest['input'] = {
      emailVerificationToken: this.emailVerificationToken
    };

    this.isBusy.set(true);

    this.apiService
      .req({
        route: 'api/ToBackendConfirmUserEmail',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendConfirmUserEmailOutput = resp.output;

          let user = output.user;
          let token = output.token;

          if (isDefined(user) && isDefined(token)) {
            // first email verification
            this.myDialogService.showEmailConfirmed();
            this.userQuery.update(user);
            localStorage.setItem(LOCAL_STORAGE_TOKEN, token);
            void this.router.navigate([PATH_LOGIN_SUCCESS], {
              replaceUrl: true
            });
          } else {
            // email was verified already
            void this.router.navigate([PATH_EMAIL_CONFIRMED], {
              replaceUrl: true
            });
          }
        }),
        take(1),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isBusy.set(false))
      )
      .subscribe();
  }
}
