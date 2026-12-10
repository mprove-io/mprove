import type { ChartType } from '#common/types/blockml/parts/chart/chart-type';

export const chartTypeIconPath: Record<ChartType, string> = {
  table: 'assets/charts/table.svg',
  pivot_table: 'assets/charts/pivot_table.svg',
  line: 'assets/charts/line.svg',
  bar: 'assets/charts/bar_vertical.svg',
  scatter: 'assets/charts/scatter.svg',
  single: 'assets/charts/single.svg',
  pie: 'assets/charts/pie.svg'
};
