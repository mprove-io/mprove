import { CommonModule } from '@angular/common';
import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  HostListener,
  OnInit
} from '@angular/core';
import {
  FormBuilder,
  type FormControl,
  type FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { DialogRef } from '@ngneat/dialog';
import { take, tap } from 'rxjs/operators';
import type { Member } from '#common/types/backend/parts/member';
import type { Role } from '#common/types/backend/parts/role';
import type { ToBackendEditMemberOutput } from '#common/types/backend/routes/members/edit-member/edit-member-output';
import type { ToBackendEditMemberRequest } from '#common/types/backend/routes/members/edit-member/edit-member-request';
import { SharedModule } from '#front/app/modules/shared/shared.module';
import { ProjectUsersQuery } from '#front/app/queries/project-users.query';
import { RolesQuery } from '#front/app/queries/roles.query';
import { ApiService } from '#front/app/services/api.service';
import { SpinnerService } from '#front/app/services/spinner.service';

export type AddRoleDialogData = {
  apiService: ApiService;
  member: Member;
  i: number;
};

@Component({
  selector: 'm-add-role-dialog',
  templateUrl: './add-role-dialog.component.html',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, ReactiveFormsModule, SharedModule]
})
export class AddRoleDialogComponent implements OnInit {
  @HostListener('window:keyup.esc')
  onEscKeyUp() {
    this.ref.close();
  }
  addRoleForm: FormGroup<{
    role: FormControl<string>;
  }>;

  projectId: string;

  availableRoles: Role[] = [];

  constructor(
    private spinnerService: SpinnerService,
    public ref: DialogRef<AddRoleDialogData>,
    private fb: FormBuilder,
    private projectUsersQuery: ProjectUsersQuery,
    private rolesQuery: RolesQuery
  ) {}

  ngOnInit() {
    let rolesState = this.rolesQuery.getValue();
    this.availableRoles = rolesState.roles.filter(
      role => this.ref.data.member.roles.indexOf(role.roleId) < 0
    );

    this.addRoleForm = this.fb.group({
      role: this.fb.control<string>(undefined, [Validators.required])
    });

    setTimeout(() => {
      (document.activeElement as HTMLElement).blur();
    }, 0);
  }

  add() {
    this.addRoleForm.markAllAsTouched();

    if (!this.addRoleForm.valid) {
      return;
    }

    this.ref.close();

    let member: Member = this.ref.data.member;

    let payload: ToBackendEditMemberRequest['input'] = {
      projectId: member.projectId,
      memberId: member.memberId,
      isAdmin: member.isAdmin,
      isEditor: member.isEditor,
      isExplorer: member.isExplorer,
      roles: [...member.roles, this.addRoleForm.value.role]
    };

    let apiService: ApiService = this.ref.data.apiService;

    apiService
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

          projectUsersState.members[this.ref.data.i] = output.member;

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

  cancel() {
    this.ref.close();
  }
}
