import {
  Component,
  EventEmitter,
  Input,
  type OnChanges,
  Output,
  type SimpleChanges
} from '@angular/core';
import { isDefined } from '#common/functions/is-defined/is-defined';
import type { Fraction } from '#common/types/blockml/parts/fraction/fraction';
import type { EventFractionUpdate } from '#common/types/front/fraction/event-fraction-update';
import { PARAMETER_VALUE_DIALOG } from '../fraction/fraction-value-input/fraction-value-input.component';
import { makeDefaultParameterFraction } from './make-default-parameter-fraction';
import type { ParameterField } from './parameter-field';
import type { ParameterFractionsChange } from './parameter-fractions-change';
import type { ParameterListenerChange } from './parameter-listener-change';

@Component({
  standalone: false,
  selector: 'm-parameter-filters',
  templateUrl: './parameter-filters.component.html',
  providers: [{ provide: PARAMETER_VALUE_DIALOG, useValue: true }]
})
export class ParameterFiltersComponent implements OnChanges {
  @Input({ required: true }) fields: ParameterField[];

  @Input() structId?: string;
  @Input() chartId?: string;
  @Input() dashboardId?: string;
  @Input() reportId?: string;
  @Input() rowId?: string;
  @Input() metricsStartDateYYYYMMDD?: string;
  @Input() isReadOnly = false;
  @Input() readOnlyTooltip?: string;
  @Input() isMetricsPage = false;
  @Input() isPlainAny = false;
  @Input() listenerLabel?: string;
  @Input() listenerTestId?: string;

  @Output() fractionsChange = new EventEmitter<ParameterFractionsChange>();
  @Output() listenerChange = new EventEmitter<ParameterListenerChange>();

  emptyPanelMinHeight?: string;

  ngOnChanges(item: SimpleChanges): void {
    let { fields, chartId, dashboardId, reportId } = item;

    let previousFields: ParameterField[] = fields?.previousValue;

    if (
      (previousFields ?? this.fields).length === 0 &&
      (this.fields.length > 0 ||
        isDefined(chartId) ||
        isDefined(dashboardId) ||
        isDefined(reportId))
    ) {
      this.emptyPanelMinHeight = undefined;
    }
  }

  changeListener(item: { fieldId: string; listenerId: string }): void {
    let { fieldId, listenerId } = item;

    this.listenerChange.emit({
      fieldId: fieldId,
      listenerId: listenerId || undefined
    });
  }

  fractionUpdate(item: {
    field: ParameterField;
    event: EventFractionUpdate;
  }): void {
    let { field, event } = item;

    let fractions: Fraction[] = field.fractions.map((fraction, index) =>
      index === event.fractionIndex ? event.fraction : fraction
    );

    this.saveFractions({ field: field, fractions: fractions });
  }

  addFraction(item: { field: ParameterField }): void {
    let { field } = item;

    let fraction: Fraction = makeDefaultParameterFraction({
      field: field,
      isPlainAny: this.isPlainAny
    });

    if (isDefined(fraction)) {
      this.saveFractions({
        field: field,
        fractions: [...field.fractions, fraction]
      });
    }
  }

  deleteFraction(item: { field: ParameterField; fractionIndex: number }): void {
    let { field, fractionIndex } = item;

    this.saveFractions({
      field: field,
      fractions: field.fractions.filter((_, index) => index !== fractionIndex)
    });
  }

  deleteFilter(item: { field: ParameterField; panel: HTMLElement }): void {
    let { field, panel } = item;

    if (!this.isReadOnly && field.required !== true) {
      if (
        this.fields.length === 1 &&
        panel.matches(':has(> .parameter-toolbar-header)')
      ) {
        this.emptyPanelMinHeight = getComputedStyle(panel).height;
      }

      this.fractionsChange.emit({ fieldId: field.id, fractions: [] });
    }
  }

  private saveFractions(item: {
    field: ParameterField;
    fractions: Fraction[];
  }): void {
    let { field, fractions } = item;

    if (
      this.isReadOnly ||
      isDefined(field.listen) ||
      (field.required === true && fractions.length === 0)
    ) {
      return;
    }

    this.fractionsChange.emit({ fieldId: field.id, fractions: fractions });
  }
}
