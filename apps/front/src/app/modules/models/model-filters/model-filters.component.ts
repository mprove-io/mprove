import {
  ChangeDetectorRef,
  Component,
  Input,
  type OnChanges
} from '@angular/core';
import { tap } from 'rxjs/operators';
import type { ChartX } from '#common/types/backend/parts/chart/chart-x';
import type { MconfigX } from '#common/types/backend/parts/mconfig/mconfig-x';
import type { Filter } from '#common/types/blockml/parts/filter/filter';
import type { FileStore } from '#common/types/blockml/parts/internal/file-store';
import { makeModelParameterFields } from '#front/app/functions/make-model-parameter-fields';
import { ChartQuery } from '#front/app/queries/chart.query';
import { ChartService } from '#front/app/services/chart.service';
import { StructService } from '#front/app/services/struct.service';
import type { ParameterField } from '../../shared/parameter-filters/parameter-field';
import type { ParameterFractionsChange } from '../../shared/parameter-filters/parameter-fractions-change';

@Component({
  standalone: false,
  selector: 'm-model-filters',
  templateUrl: './model-filters.component.html'
})
export class ModelFiltersComponent implements OnChanges {
  @Input() storeContent: FileStore;
  @Input() canAccessChartModel = true;

  fields: ParameterField[] = [];

  mconfig: MconfigX;

  chart: ChartX;
  chart$ = this.chartQuery.select().pipe(
    tap(chart => {
      this.chart = chart;
      this.mconfig = chart.tiles[0].mconfig;

      this.ngOnChanges();
      this.cd.detectChanges();
    })
  );

  constructor(
    private chartQuery: ChartQuery,
    private cd: ChangeDetectorRef,
    private structService: StructService,
    private chartService: ChartService
  ) {}

  ngOnChanges(): void {
    this.fields = makeModelParameterFields({
      mconfig: this.mconfig,
      storeContent: this.storeContent
    });
  }

  changeFractions(item: ParameterFractionsChange): void {
    let { fieldId, fractions } = item;

    let mconfig: MconfigX = this.structService.makeMconfig();

    let filters: Filter[] = mconfig.filters.flatMap(filter =>
      filter.fieldId !== fieldId
        ? [filter]
        : fractions.length === 0
          ? []
          : [{ ...filter, fractions: fractions }]
    );

    if (mconfig.modelType === 'Malloy') {
      this.chartService.editChart({
        mconfig: mconfig,
        isDraft: this.chart.draft,
        chartId: this.chart.chartId,
        queryOperation: {
          type: 'WhereOrHaving',
          timezone: mconfig.timezone,
          filters: filters
        }
      });
    } else {
      mconfig.filters = filters;

      this.chartService.editChart({
        mconfig: mconfig,
        isDraft: this.chart.draft,
        chartId: this.chart.chartId
      });
    }
  }
}
