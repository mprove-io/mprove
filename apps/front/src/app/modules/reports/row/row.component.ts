import {
  ChangeDetectorRef,
  Component,
  HostListener,
  ViewChild
} from '@angular/core';
import {
  FormBuilder,
  type FormControl,
  type FormGroup,
  Validators
} from '@angular/forms';
import { DialogRef } from '@ngneat/dialog';
import { tap } from 'rxjs/operators';
import {
  EMPTY_FORMAT_NUMBER,
  FORMAT_NUMBER_EXAMPLES
} from '#common/constants/top-front';
import { isDefined } from '#common/functions/is-defined/is-defined';
import type { ReportX } from '#common/types/backend/parts/report/report-x';
import type { Row } from '#common/types/blockml/parts/report/row/row';
import type { RowChange } from '#common/types/blockml/parts/report/row/row-change';
import { setValueAndMark } from '#front/app/functions/set-value-and-mark';
import type { FormPickerComponent } from '#front/app/modules/shared/form-picker/form-picker.component';
import { ReportQuery } from '#front/app/queries/report.query';
import { StructQuery } from '#front/app/queries/struct.query';
import { DataService } from '#front/app/services/data.service';
import { ReportService } from '#front/app/services/report.service';
import { ValidationService } from '#front/app/services/validation.service';

export type RowDialogData = { reportId: string; rowId: string };

@Component({
  standalone: false,
  selector: 'm-row',
  templateUrl: './row.component.html'
})
export class RowComponent {
  @ViewChild('formatNumberSelect', { static: false })
  formatNumberSelectElement: FormPickerComponent;

  @HostListener('window:keyup.esc')
  onEscKeyUp() {
    this.formatNumberSelectElement?.close();
  }

  formulaForm: FormGroup<{
    formula: FormControl<string>;
  }> = this.fb.group({
    formula: this.fb.control<string>(undefined, [Validators.required])
  });

  nameForm: FormGroup<{
    name: FormControl<string>;
  }> = this.fb.group({
    name: this.fb.control<string>(undefined, [Validators.required])
  });

  formatNumberForm: FormGroup<{
    formatNumber: FormControl<string>;
  }> = this.fb.group({
    formatNumber: this.fb.control<string>(undefined, [
      ValidationService.formatNumberValidator,
      Validators.maxLength(255)
    ])
  });

  currencyPrefixForm: FormGroup<{
    currencyPrefix: FormControl<string>;
  }> = this.fb.group({
    currencyPrefix: this.fb.control<string>(undefined, [
      Validators.maxLength(255)
    ])
  });

  currencySuffixForm: FormGroup<{
    currencySuffix: FormControl<string>;
  }> = this.fb.group({
    currencySuffix: this.fb.control<string>(undefined, [
      Validators.maxLength(255)
    ])
  });

  isShowFormatOptions = false;

  row?: Row;
  report$ = this.reportQuery.select().pipe(
    tap(report => {
      let row: Row =
        report.reportId === this.ref.data.reportId
          ? report.rows.find(
              candidate => candidate.rowId === this.ref.data.rowId
            )
          : undefined;

      if (!isDefined(row)) {
        this.ref.close();

        return;
      }

      if (row === this.row) {
        return;
      }

      this.row = row;

      let struct = this.structQuery.getValue();

      this.formatNumberExamples = FORMAT_NUMBER_EXAMPLES.map(example => ({
        ...example,
        output:
          example.id === EMPTY_FORMAT_NUMBER
            ? 'Empty'
            : this.dataService.d3FormatValue({
                value: example.input,
                formatNumber: example.id,
                fieldResult: 'number',
                currencyPrefix:
                  row.currencyPrefix ?? struct.mproveConfig.currencyPrefix,
                currencySuffix:
                  row.currencySuffix ?? struct.mproveConfig.currencySuffix,
                thousandsSeparator: struct.mproveConfig.thousandsSeparator
              })
      }));

      if (row.rowType === 'formula') {
        setValueAndMark({
          control: this.formulaForm.controls['formula'],
          value: row.formula
        });
      }

      if (row.rowType === 'header' || row.rowType === 'formula') {
        setValueAndMark({
          control: this.nameForm.controls['name'],
          value: row.name
        });
      }

      if (row.rowType === 'formula' || row.rowType === 'metric') {
        setValueAndMark({
          control: this.formatNumberForm.controls['formatNumber'],
          value: row.formatNumber
        });

        setValueAndMark({
          control: this.currencyPrefixForm.controls['currencyPrefix'],
          value: row.currencyPrefix ?? struct.mproveConfig.currencyPrefix
        });

        setValueAndMark({
          control: this.currencySuffixForm.controls['currencySuffix'],
          value: row.currencySuffix ?? struct.mproveConfig.currencySuffix
        });
      }

      this.cd.detectChanges();
    })
  );

  formatNumberExamples: any = [];

  constructor(
    private cd: ChangeDetectorRef,
    private ref: DialogRef<RowDialogData>,
    private structQuery: StructQuery,
    private fb: FormBuilder,
    private reportService: ReportService,
    private reportQuery: ReportQuery,
    private dataService: DataService
  ) {}

  formulaBlur() {
    let value = this.formulaForm.controls['formula'].value;

    if (!this.formulaForm.valid || this.row.formula === value) {
      return;
    }

    let report = this.reportQuery.getValue();

    let rowChange: RowChange = {
      rowId: this.row.rowId,
      formula: value
    };

    this.reportService.modifyRows({
      report: report,
      changeType: 'EditFormula',
      rowChange: rowChange,
      rowIds: undefined,
      reportFields: report.fields,
      chart: undefined
    });
  }

  nameBlur() {
    let value = this.nameForm.controls['name'].value;

    if (!this.nameForm.valid || this.row.name === value) {
      return;
    }

    let report = this.reportQuery.getValue();

    let rowChange: RowChange = {
      rowId: this.row.rowId,
      name: value
    };

    this.reportService.modifyRows({
      report: report,
      changeType: 'EditInfo',
      rowChange: rowChange,
      rowIds: undefined,
      reportFields: report.fields,
      chart: undefined
    });
  }

  formatNumberBlur() {
    (document.activeElement as HTMLElement).blur();

    let value = this.formatNumberForm.controls['formatNumber'].value;

    if (!this.formatNumberForm.valid || this.row.formatNumber === value) {
      return;
    }

    let report = this.reportQuery.getValue();

    let rowChange: RowChange = {
      rowId: this.row.rowId,
      formatNumber: value
    };

    this.reportService.modifyRows({
      report: report,
      changeType: 'EditInfo',
      rowChange: rowChange,
      rowIds: undefined,
      reportFields: report.fields,
      chart: undefined
    });
  }

  currencyPrefixBlur() {
    let value = this.currencyPrefixForm.controls['currencyPrefix'].value;

    if (!this.currencyPrefixForm.valid || this.row.currencyPrefix === value) {
      return;
    }

    let report = this.reportQuery.getValue();

    let rowChange: RowChange = {
      rowId: this.row.rowId,
      currencyPrefix: value
    };

    this.reportService.modifyRows({
      report: report,
      changeType: 'EditInfo',
      rowChange: rowChange,
      rowIds: undefined,
      reportFields: report.fields,
      chart: undefined
    });
  }

  currencySuffixBlur() {
    let value = this.currencySuffixForm.controls['currencySuffix'].value;

    if (!this.currencySuffixForm.valid || this.row.currencySuffix === value) {
      return;
    }

    let report = this.reportQuery.getValue();

    let rowChange: RowChange = {
      rowId: this.row.rowId,
      currencySuffix: value
    };

    this.reportService.modifyRows({
      report: report,
      changeType: 'EditInfo',
      rowChange: rowChange,
      rowIds: undefined,
      reportFields: report.fields,
      chart: undefined
    });
  }

  deleteRow(): void {
    let report: ReportX = this.reportQuery.getValue();

    this.reportService.modifyRows({
      report: report,
      changeType: 'Delete',
      rowChange: undefined,
      rowIds: [this.row.rowId],
      reportFields: report.fields,
      chart: undefined
    });
    this.ref.close();
  }

  toggleShowFormatOptions() {
    this.isShowFormatOptions = !this.isShowFormatOptions;
    this.cd.detectChanges();
  }
}
