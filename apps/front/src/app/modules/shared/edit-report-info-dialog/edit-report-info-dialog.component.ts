import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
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
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import { makeCopy } from '#common/functions/make-copy/make-copy';
import type { ReportUnit } from '#common/types/backend/parts/report/report-unit';
import type { Role } from '#common/types/backend/parts/role';
import type { ToBackendSaveModifyReportOutput } from '#common/types/backend/routes/reports/save-modify-report/save-modify-report-output';
import type { ToBackendSaveModifyReportRequest } from '#common/types/backend/routes/reports/save-modify-report/save-modify-report-request';
import type { ToBackendGetRolesOutput } from '#common/types/backend/routes/roles/get-roles/get-roles-output';
import type { ToBackendGetRolesRequest } from '#common/types/backend/routes/roles/get-roles/get-roles-request';
import type { Space } from '#common/types/blockml/parts/space';
import type { RepoType } from '#common/types/disk/parts/repo/repo-type';
import type { AccessRoleCombined } from '#common/types/shared/access-role-combined';
import { isUnitInfoUnchanged } from '#front/app/functions/is-unit-info-unchanged';
import { makeUnitDisplayPath } from '#front/app/functions/make-unit-display-path';
import { setValueAndMark } from '#front/app/functions/set-value-and-mark';
import { getEditSpace } from '#front/app/functions/space/get-edit-space';
import { railMenuTooltip } from '#front/app/modules/navbar/rail-menu-tooltip';
import type { FormPickerComponent } from '#front/app/modules/shared/form-picker/form-picker.component';
import { MemberQuery } from '#front/app/queries/member.query';
import { ReportQuery } from '#front/app/queries/report.query';
import { ReportsQuery } from '#front/app/queries/reports.query';
import { StructQuery, StructState } from '#front/app/queries/struct.query';
import { UiQuery } from '#front/app/queries/ui.query';
import { UserQuery } from '#front/app/queries/user.query';
import { ApiService } from '#front/app/services/api.service';
import { SpinnerService } from '#front/app/services/spinner.service';
import { SharedModule } from '../shared.module';

export type EditReportInfoDialogData = {
  apiService: ApiService;
  projectId: string;
  repoId: string;
  repoType: RepoType;
  branchId: string;
  envId: string;
  report: ReportUnit;
};

type SpaceOption = typeof EMPTY_SPACE;

@Component({
  selector: 'm-edit-report-info-dialog',
  templateUrl: '../edit-unit-info-dialog.component.html',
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
export class EditReportInfoDialogComponent implements OnInit {
  @ViewChild('roleSelect', { static: false })
  roleSelectElement: FormPickerComponent;

  @ViewChild('spaceSelect', { static: false })
  spaceSelectElement: FormPickerComponent;

  @HostListener('window:keyup.esc')
  onEscKeyUp() {
    this.roleSelectElement?.close();
    this.spaceSelectElement?.close();
    this.ref.close();
  }

  readonly unitLabel = 'Report';
  readonly menuTooltip = railMenuTooltip;

  readonly emptySpace: SpaceOption = {
    ...makeCopy(EMPTY_SPACE),
    label: 'None'
  };

  unitPath: string;

  titleForm: FormGroup<{
    title: FormControl<string>;
  }> = this.fb.group({
    title: this.fb.control<string>(undefined, [
      Validators.required,
      Validators.maxLength(255)
    ])
  });

  roles: Role[] = [];
  selectedAccessRoles: string[] = [];
  selectedSpace: string;
  combinedAccessRoles: AccessRoleCombined[] = [];
  rolesAtOpen?: AccessRoleCombined[];
  canChangeSpace = false;
  spacesPlusEmpty: SpaceOption[] = [this.emptySpace];

  struct: StructState;

  constructor(
    private spinnerService: SpinnerService,
    public ref: DialogRef<EditReportInfoDialogData>,
    private fb: FormBuilder,
    private userQuery: UserQuery,
    private memberQuery: MemberQuery,
    private reportsQuery: ReportsQuery,
    private reportQuery: ReportQuery,
    private structQuery: StructQuery,
    private uiQuery: UiQuery,
    private cd: ChangeDetectorRef
  ) {}

  makeSpacesPlusEmpty(item: { spaces: Space[] }): SpaceOption[] {
    let { spaces } = item;

    let spaceOptions: SpaceOption[] = (spaces ?? [])
      .filter(x => getEditSpace({ space: x.space }) !== EMPTY_SPACE_NAME)
      .map(space => ({
        ...space,
        label: this.makeSpaceLabel({ space: space, spaces: spaces ?? [] })
      }));

    let options: SpaceOption[] = [this.emptySpace, ...spaceOptions];

    return options;
  }

  makeSpaceLabel(item: { space: Space; spaces: Space[] }) {
    let { space, spaces } = item;
    let parts = space.space.split('.');
    let currentSpace = '';

    return parts
      .map((part, index) => {
        currentSpace = index === 0 ? part : `${currentSpace}.${part}`;

        let foundSpace = spaces.find(x => x.space === currentSpace);

        return foundSpace?.title || part;
      })
      .join(' - ');
  }

  updateCombinedAccessRoles() {
    let selectedSpace = this.struct?.spaces?.find(
      x => x.space === this.selectedSpace
    );

    let combinedAccessRoles = (selectedSpace?.accessRolesCombined ?? []).map(
      x => ({
        role: x.role,
        isDirect: false
      })
    );

    this.selectedAccessRoles.forEach(role => {
      let existingRole = combinedAccessRoles.find(x => x.role === role);

      if (existingRole) {
        existingRole.isDirect = true;
      } else {
        combinedAccessRoles.push({ role: role, isDirect: true });
      }
    });

    this.combinedAccessRoles = combinedAccessRoles;
  }

  spaceChange() {
    this.updateCombinedAccessRoles();
    this.updateSelectedReportPath();
  }

  accessRolesChange() {
    this.updateCombinedAccessRoles();
  }

  ngOnInit() {
    let member = this.memberQuery.getValue();

    this.canChangeSpace = member.isAdmin === true || member.isEditor === true;
    this.struct = this.structQuery.getValue();
    this.spacesPlusEmpty = this.makeSpacesPlusEmpty({
      spaces: this.struct.spaces
    });

    setValueAndMark({
      control: this.titleForm.controls['title'],
      value: this.ref.data.report.title
    });

    this.selectedAccessRoles = [...(this.ref.data.report.accessRoles || [])];
    this.selectedSpace = getEditSpace({ space: this.ref.data.report.space });
    this.updateCombinedAccessRoles();
    this.updateSelectedReportPath();

    this.loadRoles();

    setTimeout(() => {
      (document.activeElement as HTMLElement).blur();
    }, 0);
  }

  updateSelectedReportPath() {
    let alias = this.userQuery.getValue().alias;

    this.unitPath = makeUnitDisplayPath({
      projectId: this.ref.data.projectId,
      mproveDirValue: this.struct.mproveConfig.mproveDirValue,
      userAlias: alias,
      selectedSpace: this.selectedSpace,
      unitId: this.ref.data.report.reportId,
      filePath: this.ref.data.report.filePath,
      unitSpace: getEditSpace({ space: this.ref.data.report.space }),
      extension: '.report',
      spaces: this.struct.spaces
    });
  }

  save() {
    if (this.titleForm.controls['title'].valid) {
      this.ref.close();

      if (
        isUnitInfoUnchanged({
          unit: this.ref.data.report,
          title: this.titleForm.controls['title'].value,
          selectedSpace: this.selectedSpace,
          selectedAccessRoles: this.selectedAccessRoles
        })
      ) {
        return;
      }

      let uiState = this.uiQuery.getValue();

      let newTitle: string = this.titleForm.controls['title'].value;
      let roles = [...this.selectedAccessRoles];

      let payload: ToBackendSaveModifyReportRequest['input'] = {
        projectId: this.ref.data.projectId,
        repoId: this.ref.data.repoId,
        branchId: this.ref.data.branchId,
        envId: this.ref.data.envId,
        fromReportId: this.ref.data.report.reportId,
        modReportId: this.ref.data.report.reportId,
        title: newTitle.trim(),
        space:
          this.selectedSpace === EMPTY_SPACE_NAME
            ? undefined
            : this.selectedSpace,
        accessRoles: roles,
        timezone: uiState.timezone,
        timeSpec: uiState.timeSpec,
        timeRangeFractionBrick: uiState.timeRangeFraction.brick,
        newReportFields: undefined,
        chart: undefined
      };

      let apiService: ApiService = this.ref.data.apiService;

      apiService
        .req({
          route: 'api/ToBackendSaveModifyReport',
          payload: payload
        })
        .pipe(
          tap(async resp => {
            if (resp.type !== 'Success') {
              return;
            }

            let output: ToBackendSaveModifyReportOutput = resp.output;

            if (isUndefined(output.reportSpaceNodes)) {
              return;
            }

            let newReport = output.report;

            if (isDefined(newReport)) {
              this.reportsQuery.update({
                reportUnitDrafts: output.reportUnitDrafts,
                reportSpaceNodes: output.reportSpaceNodes
              });

              let currentReport = this.reportQuery.getValue();

              if (currentReport.reportId === newReport.reportId) {
                this.reportQuery.update(newReport);
              }
            }
          }),
          take(1),
          this.spinnerService.appTrack()
        )
        .subscribe();
    }
  }

  loadRoles() {
    let payload: ToBackendGetRolesRequest['input'] = {
      projectId: this.ref.data.projectId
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
