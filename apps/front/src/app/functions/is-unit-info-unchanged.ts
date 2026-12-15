import type { ChartUnit } from '#common/types/backend/parts/chart/chart-unit';
import type { DashboardUnit } from '#common/types/backend/parts/dashboard/dashboard-unit';
import type { ReportUnit } from '#common/types/backend/parts/report/report-unit';
import { getEditSpace } from '#front/app/functions/space/get-edit-space';

export function isUnitInfoUnchanged(item: {
  unit: ChartUnit | DashboardUnit | ReportUnit;
  title: string;
  selectedSpace: string;
  selectedAccessRoles: string[];
}): boolean {
  let { unit, title, selectedSpace, selectedAccessRoles } = item;

  let originalRoles: string[] = unit.accessRoles ?? [];

  let isUnchanged: boolean =
    title.trim() === unit.title.trim() &&
    selectedSpace === getEditSpace({ space: unit.space }) &&
    selectedAccessRoles.length === originalRoles.length &&
    originalRoles.every(role => selectedAccessRoles.includes(role));

  return isUnchanged;
}
