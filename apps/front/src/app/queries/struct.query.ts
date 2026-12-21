import { Injectable } from '@angular/core';
import { createStore, select, withProps } from '@ngneat/elf';
import {
  combineLatest,
  distinctUntilChanged,
  map,
  type Observable
} from 'rxjs';
import { getBranchValidationStatus } from '#common/functions/get-branch-validation-status/get-branch-validation-status';
import type { BranchValidationStatus } from '#common/types/backend/parts/branches/branch-validation-status';
import type { StructX } from '#common/types/backend/parts/struct/struct-x';
import { BaseQuery } from './base.query';
import { NavQuery, type NavState } from './nav.query';

export type StructState = StructX;

let structState: StructState = {
  projectId: undefined,
  structId: undefined,
  mproveConfig: {
    mproveDirValue: undefined,
    caseSensitiveStringFilters: false,
    weekStart: undefined,
    allowTimezones: false,
    defaultTimezone: undefined,
    formatNumber: undefined,
    currencyPrefix: undefined,
    currencySuffix: undefined,
    thousandsSeparator: undefined
  },
  errors: [],
  modelFilePaths: [],
  metrics: [],
  presets: [],
  spaces: [],
  mproveVersion: undefined,
  serverTs: undefined
};

@Injectable({ providedIn: 'root' })
export class StructQuery extends BaseQuery<StructState> {
  metrics$ = this.store.pipe(select(state => state.metrics));

  readonly validationStatus$: Observable<BranchValidationStatus> =
    combineLatest([this.navQuery.select(), this.select()]).pipe(
      map(([nav, struct]: [NavState, StructState]) =>
        getBranchValidationStatus({
          structId: struct.structId,
          needValidate: nav.needValidate,
          hasErrors: struct.errors.length > 0
        })
      ),
      distinctUntilChanged()
    );

  constructor(private navQuery: NavQuery) {
    super(createStore({ name: 'struct' }, withProps<StructState>(structState)));
  }
}
