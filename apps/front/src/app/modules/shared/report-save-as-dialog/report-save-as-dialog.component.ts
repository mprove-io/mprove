import {
  ChangeDetectorRef,
  Component,
  HostListener,
  OnInit,
  ViewChild
} from '@angular/core';
import {
  FormBuilder,
  type FormControl,
  type FormGroup,
  Validators
} from '@angular/forms';
import uFuzzy from '@leeoniya/ufuzzy';
import { DialogRef } from '@ngneat/dialog';
import { take, tap } from 'rxjs/operators';
import { EMPTY_SPACE, EMPTY_SPACE_NAME } from '#common/constants/top-front';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import { makeCopy } from '#common/functions/make-copy/make-copy';
import { makeId } from '#common/functions/make-id/make-id';
import type { ReportUnit } from '#common/types/backend/parts/report/report-unit';
import type { ReportX } from '#common/types/backend/parts/report/report-x';
import type { Role } from '#common/types/backend/parts/role';
import type { ToBackendSaveCreateReportOutput } from '#common/types/backend/routes/reports/save-create-report/save-create-report-output';
import type { ToBackendSaveCreateReportRequest } from '#common/types/backend/routes/reports/save-create-report/save-create-report-request';
import type { ToBackendSaveModifyReportOutput } from '#common/types/backend/routes/reports/save-modify-report/save-modify-report-output';
import type { ToBackendSaveModifyReportRequest } from '#common/types/backend/routes/reports/save-modify-report/save-modify-report-request';
import type { ToBackendGetRolesOutput } from '#common/types/backend/routes/roles/get-roles/get-roles-output';
import type { ToBackendGetRolesRequest } from '#common/types/backend/routes/roles/get-roles/get-roles-request';
import type { Space } from '#common/types/blockml/parts/space';
import type { AccessRoleCombined } from '#common/types/shared/access-role-combined';
import { makeUnitDisplayPath } from '#front/app/functions/make-unit-display-path';
import { setValueAndMark } from '#front/app/functions/set-value-and-mark';
import type { FormPickerComponent } from '#front/app/modules/shared/form-picker/form-picker.component';
import type { ReportSaveAs } from '#front/app/modules/shared/report-save-as-dialog/report-save-as';
import { MemberQuery } from '#front/app/queries/member.query';
import { NavQuery } from '#front/app/queries/nav.query';
import { ReportQuery } from '#front/app/queries/report.query';
import { ReportsQuery } from '#front/app/queries/reports.query';
import { StructQuery, StructState } from '#front/app/queries/struct.query';
import { UiQuery } from '#front/app/queries/ui.query';
import { UserQuery } from '#front/app/queries/user.query';
import { ApiService } from '#front/app/services/api.service';
import { NavigateService } from '#front/app/services/navigate.service';
import { SpinnerService } from '#front/app/services/spinner.service';

export type ReportSaveAsDialogData = {
  apiService: ApiService;
  reports: ReportUnit[];
  report: ReportX;
};

type SpaceOption = typeof EMPTY_SPACE;

@Component({
  standalone: false,
  selector: 'm-report-save-as-dialog',
  templateUrl: './report-save-as-dialog.component.html'
})
export class ReportSaveAsDialogComponent implements OnInit {
  @ViewChild('reportSaveAsDialogExistingReportSelect', { static: false })
  reportSaveAsDialogExistingReportSelectElement: FormPickerComponent;

  @ViewChild('reportSaveAsDialogRoleSelect', { static: false })
  reportSaveAsDialogRoleSelectElement: FormPickerComponent;

  @ViewChild('reportSaveAsDialogSpaceSelect', { static: false })
  reportSaveAsDialogSpaceSelectElement: FormPickerComponent;

  @HostListener('window:keyup.esc')
  onEscKeyUp() {
    this.reportSaveAsDialogExistingReportSelectElement?.close();
    this.reportSaveAsDialogRoleSelectElement?.close();
    this.reportSaveAsDialogSpaceSelectElement?.close();
  }

  emptySpaceName = EMPTY_SPACE_NAME;

  spinnerNameReportSaveAs: string = 'ReportSaveAs';

  report: ReportX;

  titleForm: FormGroup<{
    title: FormControl<string>;
  }> = this.fb.group({
    title: this.fb.control<string>(undefined, [
      Validators.required,
      Validators.maxLength(255)
    ])
  });

  saveAs: ReportSaveAs = 'NEW_REPORT';

  newReportId: string;

  fromReportId: string;
  newReportPath: string;

  selectedReportId: any; // string
  selectedRepPath: string;

  reports: ReportUnit[];

  roles: Role[] = [];
  selectedAccessRoles: string[] = [];
  selectedSpace: string;
  combinedAccessRoles: AccessRoleCombined[] = [];
  spacesPlusEmpty: SpaceOption[] = [makeCopy(EMPTY_SPACE)];
  canSpecifyReportSpace = false;

  struct: StructState;

  constructor(
    private spinnerService: SpinnerService,
    public ref: DialogRef<ReportSaveAsDialogData>,
    private fb: FormBuilder,
    private userQuery: UserQuery,
    private memberQuery: MemberQuery,
    private navQuery: NavQuery,
    private reportQuery: ReportQuery,
    private reportsQuery: ReportsQuery,
    private uiQuery: UiQuery,
    private structQuery: StructQuery,
    private navigateService: NavigateService,
    private cd: ChangeDetectorRef
  ) {}

  makeSpacesPlusEmpty(item: { spaces: Space[] }): SpaceOption[] {
    let { spaces } = item;

    let spaceOptions = (spaces ?? []).map(space => ({
      ...space,
      label: this.makeSpaceLabel({ space: space, spaces: spaces ?? [] })
    }));

    return [makeCopy(EMPTY_SPACE), ...spaceOptions];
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
    this.updatePaths();
  }

  accessRolesChange() {
    this.updateCombinedAccessRoles();
  }

  ngOnInit() {
    this.report = this.ref.data.report;

    let member = this.memberQuery.getValue();

    this.canSpecifyReportSpace =
      member.isAdmin === true || member.isEditor === true;

    this.struct = this.structQuery.getValue();

    this.spacesPlusEmpty = this.makeSpacesPlusEmpty({
      spaces: this.struct.spaces
    });

    this.fromReportId = this.ref.data.report.reportId;
    this.newReportId =
      this.report.draft === true ? this.fromReportId : makeId();

    setValueAndMark({
      control: this.titleForm.controls['title'],
      value: this.report.title
    });

    this.selectedAccessRoles = [...(this.report.accessRoles || [])];
    this.selectedSpace = this.canSpecifyReportSpace
      ? (this.report.space ?? EMPTY_SPACE.space)
      : EMPTY_SPACE.space;
    this.updateCombinedAccessRoles();

    let userAlias = this.userQuery.getValue().alias;

    let availableReports =
      this.canSpecifyReportSpace === true
        ? this.ref.data.reports
        : this.ref.data.reports.filter(x => x.author === userAlias);

    this.reports = availableReports.map(x => {
      (x as any).disabled = !x.canEditOrDeleteReport;
      return x;
    });

    this.loadRoles();

    this.updatePaths();

    setTimeout(() => {
      (document.activeElement as HTMLElement).blur();
    }, 0);
  }

  save() {
    if (this.titleForm.controls['title'].valid) {
      this.ref.close();

      let newTitle = this.titleForm.controls['title'].value;
      let roles = [...this.selectedAccessRoles];

      if (this.saveAs === 'NEW_REPORT') {
        this.saveAsNewRep({
          newTitle: newTitle,
          roles: roles
        });
      } else if (this.saveAs === 'REPLACE_EXISTING_REPORT') {
        this.saveAsExistingRep({
          newTitle: newTitle,
          roles: roles
        });
      }
    }
  }

  newRepOnClick() {
    this.saveAs = 'NEW_REPORT';
    this.selectedAccessRoles = [];
    this.selectedSpace = EMPTY_SPACE.space;
    this.updateCombinedAccessRoles();
    this.updatePaths();
  }

  existingRepOnClick() {
    this.saveAs = 'REPLACE_EXISTING_REPORT';
    this.selectedReportId = undefined;
    this.selectedRepPath = '';
    this.selectedAccessRoles = [];
    this.selectedSpace = EMPTY_SPACE.space;
    this.updateCombinedAccessRoles();
    this.updatePaths();
  }

  existingReportSearchFn(term: string, report: ReportUnit) {
    let trimmedTerm = term?.trim();

    if (!trimmedTerm) {
      return true;
    }

    let haystack = [
      `${isDefined(report.title) ? report.title : report.reportId} ${report.author ?? ''}`
    ];
    let opts = {};
    let uf = new uFuzzy(opts);
    let idxs = uf.filter(haystack, trimmedTerm);

    return idxs != null && idxs.length > 0;
  }

  saveAsNewRep(item: { newTitle: string; roles: string[] }) {
    let { newTitle, roles } = item;

    let nav = this.navQuery.getValue();
    let uiState = this.uiQuery.getValue();

    let payload: ToBackendSaveCreateReportRequest['input'] = {
      projectId: nav.projectId,
      repoId: nav.repoId,
      branchId: nav.branchId,
      envId: nav.envId,
      newReportId: this.newReportId,
      fromReportId: this.fromReportId,
      title: newTitle,
      space:
        this.selectedSpace === EMPTY_SPACE_NAME
          ? undefined
          : this.selectedSpace,
      accessRoles: roles,
      timezone: uiState.timezone,
      timeSpec: uiState.timeSpec,
      timeRangeFractionBrick: uiState.timeRangeFraction.brick,
      newReportFields: this.report.fields,
      chart: this.report.chart
    };

    let apiService: ApiService = this.ref.data.apiService;

    apiService
      .req({
        route: 'api/ToBackendSaveCreateReport',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendSaveCreateReportOutput = resp.output;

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

            this.navigateService.navigateToReport({
              reportId: output.report.reportId
            });
          }
        }),
        take(1),
        this.spinnerService.appTrack()
      )
      .subscribe();
  }

  saveAsExistingRep(item: { newTitle: string; roles: string[] }) {
    let { newTitle, roles } = item;

    let nav = this.navQuery.getValue();
    let uiState = this.uiQuery.getValue();

    let payload: ToBackendSaveModifyReportRequest['input'] = {
      projectId: nav.projectId,
      repoId: nav.repoId,
      branchId: nav.branchId,
      envId: nav.envId,
      modReportId: this.selectedReportId,
      fromReportId: this.fromReportId,
      title: newTitle,
      space:
        this.selectedSpace === EMPTY_SPACE_NAME
          ? undefined
          : this.selectedSpace,
      accessRoles: roles,
      timezone: uiState.timezone,
      timeSpec: uiState.timeSpec,
      timeRangeFractionBrick: uiState.timeRangeFraction.brick,
      newReportFields: this.report.fields,
      chart: this.report.chart
    };

    let apiService: ApiService = this.ref.data.apiService;

    apiService
      .req({
        route: 'api/ToBackendSaveModifyReport',
        payload: payload
      })
      .pipe(
        tap(resp => {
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

            this.navigateService.navigateToReport({
              reportId: output.report.reportId
            });
          }
        }),
        take(1),
        this.spinnerService.appTrack()
      )
      .subscribe();
  }

  selectedReportChange() {
    if (isDefined(this.selectedReportId)) {
      let selectedReport = this.reports.find(
        x => x.reportId === this.selectedReportId
      );
      this.titleForm.controls['title'].setValue(selectedReport.title);
      this.selectedAccessRoles = [...(selectedReport.accessRoles || [])];
      this.selectedSpace = selectedReport.space ?? EMPTY_SPACE.space;
      this.updateCombinedAccessRoles();
      this.updatePaths();
      this.cd.detectChanges();
    }
  }

  loadRoles() {
    let nav = this.navQuery.getValue();

    let payload: ToBackendGetRolesRequest['input'] = {
      projectId: nav.projectId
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

          let newSortedRoles = output.roles.sort((a, b) =>
            a.roleId > b.roleId ? 1 : b.roleId > a.roleId ? -1 : 0
          );

          this.roles = newSortedRoles;
          this.cd.detectChanges();
        }),
        take(1)
      )
      .subscribe();
  }

  updatePaths() {
    let alias = this.userQuery.getValue().alias;
    let nav = this.navQuery.getValue();

    this.newReportPath = makeUnitDisplayPath({
      projectId: nav.projectId,
      mproveDirValue: this.struct.mproveConfig.mproveDirValue,
      userAlias: alias,
      selectedSpace: this.selectedSpace,
      unitId: this.newReportId,
      filePath: undefined,
      unitSpace: EMPTY_SPACE_NAME,
      extension: '.report',
      spaces: this.struct.spaces
    });

    if (isUndefined(this.selectedReportId) || isUndefined(this.reports)) {
      this.selectedRepPath = '';
      return;
    }

    let selectedReport = this.reports.find(
      x => x.reportId === this.selectedReportId
    );

    if (isDefined(selectedReport)) {
      this.selectedRepPath = makeUnitDisplayPath({
        projectId: nav.projectId,
        mproveDirValue: this.struct.mproveConfig.mproveDirValue,
        userAlias: alias,
        selectedSpace: this.selectedSpace,
        unitId: selectedReport.reportId,
        filePath: selectedReport.filePath,
        unitSpace: selectedReport.space,
        extension: '.report',
        spaces: this.struct.spaces
      });
    }
  }

  cancel() {
    this.ref.close();
  }
}
