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
import { SERVER_USERS_PAGE_TITLE } from '#common/constants/page-titles';
import { USERS_PER_PAGE } from '#common/constants/top-front';
import type { ServerUsersItem } from '#common/types/backend/parts/users/server-users-item';
import {
  type ServerUsersSort,
  zServerUsersSort
} from '#common/types/backend/parts/users/server-users-sort';
import type { ToBackendGetServerUsersOutput } from '#common/types/backend/routes/users/get-server-users/get-server-users-output';
import type { ToBackendGetServerUsersRequest } from '#common/types/backend/routes/users/get-server-users/get-server-users-request';
import { makeInitials } from '#front/app/functions/make-initials';
import { ServerUsersQuery } from '#front/app/queries/server-users.query';
import { ApiService } from '#front/app/services/api.service';
import { MyDialogService } from '#front/app/services/my-dialog.service';

export type ServerUsersItemExtended = ServerUsersItem & { initials: string };

function formatCreatedTs(item: { ts: number }): string {
  let { ts } = item;
  let d = new Date(ts);
  let day = d.getDate();
  let month = d.toLocaleString('en-US', { month: 'short' });
  let year = d.getFullYear();
  let hh = d.getHours().toString().padStart(2, '0');
  let mm = d.getMinutes().toString().padStart(2, '0');
  return `${day} ${month} ${year} ${hh}:${mm}`;
}

@Component({
  standalone: false,
  selector: 'm-server-users',
  templateUrl: './server-users.component.html'
})
export class ServerUsersComponent implements OnInit {
  pageTitle = SERVER_USERS_PAGE_TITLE;

  currentPage = 1;

  perPage: number = USERS_PER_PAGE;

  sort: ServerUsersSort = 'created-desc';

  readonly sortOptions: { value: ServerUsersSort; label: string }[] = [
    { value: 'created-desc', label: 'Created (newest first)' },
    { value: 'created-asc', label: 'Created (oldest first)' },
    { value: 'email-asc', label: 'Email (A–Z)' },
    { value: 'email-desc', label: 'Email (Z–A)' },
    { value: 'alias-asc', label: 'Alias (A–Z)' },
    { value: 'alias-desc', label: 'Alias (Z–A)' }
  ];

  readonly isPageLoading: WritableSignal<boolean> = signal(false);

  private readonly destroyRef: DestroyRef = inject(DestroyRef);

  serverUsers: ServerUsersItemExtended[] = [];
  serverUsers$ = this.serverUsersQuery.serverUsers$.pipe(
    tap(x => {
      this.serverUsers = x.map(user =>
        Object.assign({}, user, {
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
  total$ = this.serverUsersQuery.total$.pipe(
    tap(x => {
      this.total = x;
      this.cd.detectChanges();
    })
  );

  constructor(
    private serverUsersQuery: ServerUsersQuery,
    private apiService: ApiService,
    private myDialogService: MyDialogService,
    private cd: ChangeDetectorRef,
    private title: Title
  ) {}

  ngOnInit() {
    this.title.setTitle(this.pageTitle);
  }

  formatTs(item: { ts: number }): string {
    return formatCreatedTs(item);
  }

  changeSort(item: { value: string }): void {
    let { value } = item;

    let result: ReturnType<typeof zServerUsersSort.safeParse> =
      zServerUsersSort.safeParse(value);

    if (!result.success || result.data === this.sort) {
      return;
    }

    this.getUsers({ pageNum: 1, perPage: this.perPage, sort: result.data });
  }

  getUsers(item: {
    pageNum: number;
    perPage: number;
    sort?: ServerUsersSort;
  }): void {
    let { pageNum, perPage, sort = this.sort } = item;

    if (this.isPageLoading()) {
      return;
    }

    let payload: ToBackendGetServerUsersRequest['input'] = {
      pageNum: pageNum,
      perPage: perPage,
      sort: sort
    };

    this.isPageLoading.set(true);

    this.apiService
      .req({
        route: 'api/ToBackendGetServerUsers',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendGetServerUsersOutput = resp.output;

          this.currentPage = pageNum;
          this.perPage = perPage;
          this.sort = sort;

          this.serverUsersQuery.update({
            serverUsers: output.serverUsersList,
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
