import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  ElementRef,
  HostListener,
  OnInit,
  ViewChild
} from '@angular/core';
import {
  FormBuilder,
  type FormControl,
  type FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { DialogRef } from '@ngneat/dialog';
import { TippyDirective } from '@ngneat/helipopper';
import { take, tap } from 'rxjs/operators';
import { EMPTY_SPACE, EMPTY_SPACE_NAME } from '#common/constants/top-front';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import { makeCopy } from '#common/functions/make-copy/make-copy';
import { makeId } from '#common/functions/make-id/make-id';
import type { DashboardX } from '#common/types/backend/parts/dashboard/dashboard-x';
import type { Role } from '#common/types/backend/parts/role';
import type { ToBackendSaveCreateDashboardOutput } from '#common/types/backend/routes/dashboards/save-create-dashboard/save-create-dashboard-output';
import type { ToBackendSaveCreateDashboardRequest } from '#common/types/backend/routes/dashboards/save-create-dashboard/save-create-dashboard-request';
import type { ToBackendGetRolesOutput } from '#common/types/backend/routes/roles/get-roles/get-roles-output';
import type { ToBackendGetRolesRequest } from '#common/types/backend/routes/roles/get-roles/get-roles-request';
import type { Space } from '#common/types/blockml/parts/space';
import type { SpaceExtra } from '#common/types/front/ui/space-extra';
import type { AccessRoleCombined } from '#common/types/shared/access-role-combined';
import { makeUnitDisplayPath } from '#front/app/functions/make-unit-display-path';
import { makeSpaceExtras } from '#front/app/functions/space/make-space-extras';
import type { AccessRolesPickerComponent } from '#front/app/modules/shared/access-roles-picker/access-roles-picker.component';
import type { FormPickerComponent } from '#front/app/modules/shared/form-picker/form-picker.component';
import { DashboardUnitsQuery } from '#front/app/queries/dashboard-units.query';
import { MemberQuery } from '#front/app/queries/member.query';
import { NavQuery, NavState } from '#front/app/queries/nav.query';
import { StructQuery, StructState } from '#front/app/queries/struct.query';
import { UiQuery } from '#front/app/queries/ui.query';
import { UserQuery } from '#front/app/queries/user.query';
import { ApiService } from '#front/app/services/api.service';
import { NavigateService } from '#front/app/services/navigate.service';
import { SpinnerService } from '#front/app/services/spinner.service';
import { SharedModule } from '../../shared/shared.module';

export type CreateDashboardDialogData = {
  apiService: ApiService;
};

@Component({
  selector: 'm-create-dashboard-dialog',
  templateUrl: './create-dashboard-dialog.component.html',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    SharedModule,
    TippyDirective
  ]
})
export class CreateDashboardDialogComponent implements OnInit {
  @ViewChild('dashboardsCreateDialogRoleSelect', { static: false })
  dashboardsCreateDialogRoleSelectElement: AccessRolesPickerComponent;

  @ViewChild('dashboardsCreateDialogSpaceSelect', { static: false })
  dashboardsCreateDialogSpaceSelectElement: FormPickerComponent;

  @HostListener('window:keyup.esc')
  onEscKeyUp() {
    this.dashboardsCreateDialogRoleSelectElement?.close();
    this.dashboardsCreateDialogSpaceSelectElement?.close();
    this.ref.close();
  }

  @ViewChild('dashboardTitle') dashboardTitleElement: ElementRef;

  emptySpaceName = EMPTY_SPACE_NAME;

  dashboard: DashboardX;
  newDashboardPath: string;

  titleForm: FormGroup<{
    title: FormControl<string>;
  }> = this.fb.group({
    title: this.fb.control<string>(undefined, [Validators.maxLength(255)])
  });

  roles: Role[] = [];
  selectedAccessRoles: string[] = [];
  selectedSpace: string;
  combinedAccessRoles: AccessRoleCombined[] = [];
  spacesPlusEmpty: SpaceExtra[] = [makeCopy(EMPTY_SPACE)];
  canSpecifyDashboardSpace = false;

  newDashboardId = makeId();

  alias: string;
  alias$ = this.userQuery.alias$.pipe(
    tap(x => {
      this.alias = x;
      if (this.selectedSpace !== undefined) {
        this.updatePath();
      }
      this.cd.detectChanges();
    })
  );

  nav: NavState;
  nav$ = this.navQuery.select().pipe(
    tap(x => {
      this.nav = x;
      if (this.selectedSpace !== undefined) {
        this.updatePath();
      }
      this.cd.detectChanges();
    })
  );

  struct: StructState;
  struct$ = this.structQuery.select().pipe(
    tap(x => {
      this.struct = x;
      if (this.selectedSpace !== undefined) {
        this.updateCombinedAccessRoles();
        this.updatePath();
      }
      this.cd.detectChanges();
    })
  );

  constructor(
    private spinnerService: SpinnerService,
    public ref: DialogRef<CreateDashboardDialogData>,
    private fb: FormBuilder,
    private userQuery: UserQuery,
    private uiQuery: UiQuery,
    private navigateService: NavigateService,
    private dashboardUnitsQuery: DashboardUnitsQuery,
    private navQuery: NavQuery,
    private structQuery: StructQuery,
    private memberQuery: MemberQuery,
    private cd: ChangeDetectorRef
  ) {}

  makeSpaceExtrasPlusEmpty(item: { spaces: Space[] }): SpaceExtra[] {
    let { spaces } = item;

    let spaceExtras: SpaceExtra[] = makeSpaceExtras({
      spaces: spaces ?? []
    });

    return [makeCopy(EMPTY_SPACE), ...spaceExtras];
  }

  updateCombinedAccessRoles() {
    let selectedSpace: Space = this.struct?.spaces?.find(
      x => x.space === this.selectedSpace
    );

    let combinedAccessRoles: AccessRoleCombined[] = (
      selectedSpace?.accessRolesCombined ?? []
    ).map(x => ({
      role: x.role,
      isDirect: false
    }));

    this.selectedAccessRoles.forEach(role => {
      let existingRole: AccessRoleCombined = combinedAccessRoles.find(
        x => x.role === role
      );

      if (existingRole) {
        existingRole.isDirect = true;
      } else {
        combinedAccessRoles.push({ role: role, isDirect: true });
      }
    });

    this.combinedAccessRoles = combinedAccessRoles;
  }

  updatePath() {
    let alias = this.userQuery.getValue().alias;
    let nav = this.navQuery.getValue();
    let struct = this.structQuery.getValue();

    this.newDashboardPath = makeUnitDisplayPath({
      projectId: nav.projectId,
      mproveDirValue: struct.mproveConfig.mproveDirValue,
      userAlias: alias,
      selectedSpace: this.selectedSpace,
      unitId: this.newDashboardId,
      filePath: undefined,
      unitSpace: EMPTY_SPACE_NAME,
      extension: '.dashboard',
      spaces: struct.spaces
    });
  }

  spaceChange() {
    this.updateCombinedAccessRoles();
    this.updatePath();
  }

  accessRolesChange() {
    this.updateCombinedAccessRoles();
  }

  ngOnInit() {
    this.nav = this.navQuery.getValue();
    this.struct = this.structQuery.getValue();

    this.spacesPlusEmpty = this.makeSpaceExtrasPlusEmpty({
      spaces: this.struct.spaces
    });

    let member = this.memberQuery.getValue();

    this.canSpecifyDashboardSpace =
      member.isAdmin === true || member.isEditor === true;

    this.selectedSpace = EMPTY_SPACE.space;
    this.updateCombinedAccessRoles();
    this.updatePath();

    this.loadRoles();

    setTimeout(() => {
      this.dashboardTitleElement.nativeElement.focus();
    }, 0);
  }

  create() {
    this.titleForm.markAllAsTouched();

    if (!this.titleForm.valid) {
      return;
    }

    if (this.titleForm.controls['title'].valid) {
      this.ref.close();

      let newTitle = this.titleForm.controls['title'].value;
      let roles = [...this.selectedAccessRoles];

      this.createDashboard({
        newTitle: newTitle,
        roles: roles
      });
    }
  }

  createDashboard(item: { newTitle: string; roles: string[] }) {
    let { newTitle, roles } = item;

    let payload: ToBackendSaveCreateDashboardRequest['input'] = {
      projectId: this.nav.projectId,
      repoId: this.nav.repoId,
      branchId: this.nav.branchId,
      envId: this.nav.envId,
      newDashboardId: this.newDashboardId,
      dashboardTitle: newTitle,
      space:
        this.selectedSpace === EMPTY_SPACE_NAME
          ? undefined
          : this.selectedSpace,
      accessRoles: roles,
      timezone: this.uiQuery.getValue().timezone
    };

    let apiService: ApiService = this.ref.data.apiService;

    apiService
      .req({
        route: 'api/ToBackendSaveCreateDashboard',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendSaveCreateDashboardOutput = resp.output;

          if (isUndefined(output.dashboardSpaceNodes)) {
            return;
          }

          this.dashboardUnitsQuery.update({
            dashboardUnitDrafts: output.dashboardUnitDrafts,
            dashboardSpaceNodes: output.dashboardSpaceNodes
          });

          this.navigateService.navigateToDashboard({
            dashboardId: this.newDashboardId
          });
        }),
        take(1),
        this.spinnerService.appTrack()
      )
      .subscribe();
  }

  loadRoles() {
    let payload: ToBackendGetRolesRequest['input'] = {
      projectId: this.nav.projectId
    };

    let apiService: ApiService = this.ref.data.apiService;

    apiService
      .req({
        route: 'api/ToBackendGetRoles',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendGetRolesOutput = resp.output;

          this.roles = output.roles.sort((a, b) =>
            a.roleId > b.roleId ? 1 : b.roleId > a.roleId ? -1 : 0
          );
          this.cd.detectChanges();
        }),
        take(1)
      )
      .subscribe();
  }

  cancel() {
    this.ref.close();
  }
}
