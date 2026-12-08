import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  inject,
  type OnInit,
  signal,
  type WritableSignal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { finalize, tap } from 'rxjs/operators';
import { ORGANIZATION_USERS_PAGE_TITLE } from '#common/constants/page-titles';
import { USERS_PER_PAGE } from '#common/constants/top-front';
import type { ToBackendGetOrgUsersOutput } from '#common/types/backend/routes/org-users/get-org-users/get-org-users-output';
import type { ToBackendGetOrgUsersRequest } from '#common/types/backend/routes/org-users/get-org-users/get-org-users-request';
import type { OrgUserItemExtended } from '#common/types/front/org-user/org-user-item-extended';
import { makeInitials } from '#front/app/functions/make-initials';
import { NavQuery } from '#front/app/queries/nav.query';
import { OrgQuery } from '#front/app/queries/org.query';
import { UsersQuery } from '#front/app/queries/users.query';
import { ApiService } from '#front/app/services/api.service';
import { MyDialogService } from '#front/app/services/my-dialog.service';

@Component({
  standalone: false,
  selector: 'm-org-users',
  templateUrl: './org-users.component.html'
})
export class OrgUsersComponent implements OnInit {
  pageTitle = ORGANIZATION_USERS_PAGE_TITLE;

  currentPage = 1;

  perPage: number = USERS_PER_PAGE;

  readonly isPageLoading: WritableSignal<boolean> = signal(false);

  private readonly destroyRef: DestroyRef = inject(DestroyRef);

  orgId: string;
  orgId$ = this.navQuery.orgId$.pipe(
    tap(x => {
      this.orgId = x;
      this.cd.detectChanges();
    })
  );

  users: OrgUserItemExtended[] = [];
  users$ = this.usersQuery.users$.pipe(
    tap(x => {
      this.users = x.map(user =>
        Object.assign(user, {
          initials: makeInitials({
            firstName: user.firstName,
            lastName: user.lastName,
            alias: user.alias
          })
        })
      );
      this.cd.detectChanges();
    })
  );

  total = 0;
  total$ = this.usersQuery.total$.pipe(
    tap(x => {
      this.total = x;
      this.cd.detectChanges();
    })
  );

  constructor(
    private usersQuery: UsersQuery,
    private navQuery: NavQuery,
    private orgQuery: OrgQuery,
    private apiService: ApiService,
    private myDialogService: MyDialogService,
    private cd: ChangeDetectorRef,
    private title: Title
  ) {}

  ngOnInit() {
    this.title.setTitle(this.pageTitle);
  }

  getUsers(item: { pageNum: number; perPage: number }): void {
    let { pageNum, perPage } = item;

    if (this.isPageLoading()) {
      return;
    }

    let payload: ToBackendGetOrgUsersRequest['input'] = {
      orgId: this.orgId,
      pageNum: pageNum,
      perPage: perPage
    };

    this.isPageLoading.set(true);

    this.apiService
      .req({
        route: 'api/ToBackendGetOrgUsers',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendGetOrgUsersOutput = resp.output;

          this.currentPage = pageNum;
          this.perPage = perPage;

          this.usersQuery.update({
            users: output.orgUsersList,
            total: output.total
          });
        }),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isPageLoading.set(false))
      )
      .subscribe();
  }

  showPhoto(item: {
    userId: string;
    firstName: string;
    lastName: string;
    alias: string;
    avatarSmall: string;
  }) {
    let { userId, firstName, lastName, alias, avatarSmall } = item;

    let initials = makeInitials({
      firstName: firstName,
      lastName: lastName,
      alias: alias
    });

    this.myDialogService.showPhoto({
      avatar: avatarSmall,
      initials: initials
    });
  }
}
