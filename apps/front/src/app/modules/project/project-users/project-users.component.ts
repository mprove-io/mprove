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
import { finalize, take, tap } from 'rxjs/operators';
import { PROJECT_USERS_PAGE_TITLE } from '#common/constants/page-titles';
import { MEMBERS_PER_PAGE } from '#common/constants/top-front';
import type { Member } from '#common/types/backend/parts/member';
import type { Role } from '#common/types/backend/parts/role';
import type { ToBackendEditMemberOutput } from '#common/types/backend/routes/members/edit-member/edit-member-output';
import type { ToBackendEditMemberRequest } from '#common/types/backend/routes/members/edit-member/edit-member-request';
import type { ToBackendGetMembersOutput } from '#common/types/backend/routes/members/get-members/get-members-output';
import type { ToBackendGetMembersRequest } from '#common/types/backend/routes/members/get-members/get-members-request';
import type { MemberExtended } from '#common/types/front/member/member-extended';
import { makeInitials } from '#front/app/functions/make-initials';
import type { SearchablePickerOption } from '#front/app/modules/shared/searchable-picker/searchable-picker.component';
import { MemberQuery } from '#front/app/queries/member.query';
import { NavQuery } from '#front/app/queries/nav.query';
import { ProjectUsersQuery } from '#front/app/queries/project-users.query';
import { RolesQuery } from '#front/app/queries/roles.query';
import { UserQuery } from '#front/app/queries/user.query';
import { ApiService } from '#front/app/services/api.service';
import { MyDialogService } from '#front/app/services/my-dialog.service';
import { SpinnerService } from '#front/app/services/spinner.service';

@Component({
  standalone: false,
  selector: 'm-project-users',
  templateUrl: './project-users.component.html'
})
export class ProjectUsersComponent implements OnInit {
  pageTitle = PROJECT_USERS_PAGE_TITLE;

  currentPage = 1;

  perPage: number = MEMBERS_PER_PAGE;

  readonly isPageLoading: WritableSignal<boolean> = signal(false);

  private readonly destroyRef: DestroyRef = inject(DestroyRef);

  userId: string;
  userId$ = this.userQuery.userId$.pipe(
    tap(x => {
      this.userId = x;
      this.cd.detectChanges();
    })
  );

  projectId: string;
  projectId$ = this.navQuery.projectId$.pipe(
    tap(x => {
      this.projectId = x;
      this.cd.detectChanges();
    })
  );

  isAdmin: boolean;
  isAdmin$ = this.memberQuery.isAdmin$.pipe(
    tap(x => {
      this.isAdmin = x;
      this.cd.detectChanges();
    })
  );

  members: MemberExtended[] = [];
  members$ = this.projectUsersQuery.members$.pipe(
    tap(x => {
      this.members = x.map(member =>
        Object.assign(member, {
          initials: makeInitials({
            firstName: member.firstName,
            lastName: member.lastName,
            alias: member.alias
          })
        })
      );
      this.cd.detectChanges();
    })
  );

  total = 0;
  total$ = this.projectUsersQuery.total$.pipe(
    tap(x => {
      this.total = x;
      this.cd.detectChanges();
    })
  );

  availableRoles: SearchablePickerOption[] = [];

  roles: Role[] = [];
  roles$ = this.rolesQuery.roles$.pipe(
    tap(x => {
      this.roles = x;
      this.cd.detectChanges();
    })
  );

  constructor(
    private spinnerService: SpinnerService,
    private projectUsersQuery: ProjectUsersQuery,
    private memberQuery: MemberQuery,
    private navQuery: NavQuery,
    private rolesQuery: RolesQuery,
    private userQuery: UserQuery,
    private apiService: ApiService,
    private myDialogService: MyDialogService,
    private cd: ChangeDetectorRef,
    private title: Title
  ) {}

  ngOnInit() {
    this.title.setTitle(this.pageTitle);
  }

  getMembers(item: { pageNum: number; perPage: number }): void {
    let { pageNum, perPage } = item;

    if (this.isPageLoading()) {
      return;
    }

    let payload: ToBackendGetMembersRequest['input'] = {
      projectId: this.projectId,
      pageNum: pageNum,
      perPage: perPage
    };

    this.isPageLoading.set(true);

    this.apiService
      .req({
        route: 'api/ToBackendGetMembers',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendGetMembersOutput = resp.output;

          this.currentPage = pageNum;
          this.perPage = perPage;

          this.projectUsersQuery.update(output);
          this.rolesQuery.update({
            roles: output.roles
          });
        }),
        take(1),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isPageLoading.set(false))
      )
      .subscribe();
  }

  showPhoto(item: {
    memberId: string;
    firstName: string;
    lastName: string;
    alias: string;
    avatarSmall: string;
  }) {
    let { memberId, firstName, lastName, alias, avatarSmall } = item;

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

  inviteMember() {
    this.myDialogService.showInviteMember({
      apiService: this.apiService,
      projectId: this.projectId
    });
  }

  removeMember(member: Member) {
    this.myDialogService.showRemoveMember({
      apiService: this.apiService,
      projectId: this.projectId,
      memberId: member.memberId,
      email: member.email
    });
  }

  isAdminChange(event: any, i: number) {
    let member = this.members[i];
    let m = Object.assign({}, member, {
      isAdmin: !member.isAdmin
    });
    this.apiEditMember(m, i);
  }

  isEditorChange(event: any, i: number) {
    let member = this.members[i];
    let m = Object.assign({}, member, {
      isEditor: !member.isEditor
    });
    this.apiEditMember(m, i);
  }

  isExplorerChange(event: any, i: number) {
    let member = this.members[i];
    let m = Object.assign({}, member, {
      isExplorer: !member.isExplorer
    });
    this.apiEditMember(m, i);
  }

  apiEditMember(member: Member, i: number) {
    let payload: ToBackendEditMemberRequest['input'] = {
      projectId: member.projectId,
      memberId: member.memberId,
      isAdmin: member.isAdmin,
      isEditor: member.isEditor,
      isExplorer: member.isExplorer,
      roles: member.roles
    };

    this.apiService
      .req({
        route: 'api/ToBackendEditMember',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendEditMemberOutput = resp.output;

          let projectUsersState = this.projectUsersQuery.getValue();
          projectUsersState.members[i] = output.member;
          this.projectUsersQuery.update({
            members: [...projectUsersState.members],
            total: projectUsersState.total
          });

          if (output.member.memberId === this.userId) {
            this.memberQuery.update(output.member);
          }
        }),
        take(1),
        this.spinnerService.appTrack()
      )
      .subscribe();
  }

  prepareRoleOptions(item: { member: Member }): void {
    let { member } = item;

    this.availableRoles = this.roles
      .filter(role => member.roles.indexOf(role.roleId) < 0)
      .map(role => ({ label: role.roleId, value: role.roleId }));
  }

  addRole(item: { index: number; roleId: string }): void {
    let { index, roleId } = item;

    let member: Member = this.members[index];

    this.apiEditMember({ ...member, roles: [...member.roles, roleId] }, index);
  }

  getMemberGivens(member: Member) {
    this.myDialogService.showGetMemberGivens({
      apiService: this.apiService,
      projectId: member.projectId,
      memberId: member.memberId,
      email: member.email
    });
  }

  removeRole(member: Member, i: number, n: number) {
    let newRoles = [...member.roles];
    newRoles.splice(n, 1);

    let payload: ToBackendEditMemberRequest['input'] = {
      projectId: member.projectId,
      memberId: member.memberId,
      isAdmin: member.isAdmin,
      isEditor: member.isEditor,
      isExplorer: member.isExplorer,
      roles: newRoles
    };

    this.apiService
      .req({
        route: 'api/ToBackendEditMember',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendEditMemberOutput = resp.output;

          let projectUsersState = this.projectUsersQuery.getValue();
          projectUsersState.members[i] = output.member;

          this.projectUsersQuery.update({
            members: [...projectUsersState.members],
            total: projectUsersState.total
          });
        }),
        take(1),
        this.spinnerService.appTrack()
      )
      .subscribe();
  }
}
