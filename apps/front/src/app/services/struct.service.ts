import { Injectable } from '@angular/core';
import { tap } from 'rxjs/operators';
import { DEFAULT_CHART } from '#common/constants/mconfig-chart';

import { isDefined } from '#common/functions/is-defined/is-defined';
import { makeCopy } from '#common/functions/make-copy/make-copy';
import { makeId } from '#common/functions/make-id/make-id';
import type { MconfigX } from '#common/types/backend/parts/mconfig/mconfig-x';
import { ChartQuery } from '../queries/chart.query';
import { ModelQuery, ModelState } from '../queries/model.query';
import { StructQuery, StructState } from '../queries/struct.query';
import { UiQuery } from '../queries/ui.query';
import { UserQuery, UserState } from '../queries/user.query';

@Injectable({ providedIn: 'root' })
export class StructService {
  user: UserState;
  user$ = this.userQuery.select().pipe(
    tap(x => {
      this.user = x;
    })
  );

  struct: StructState;
  struct$ = this.structQuery.select().pipe(
    tap(x => {
      this.struct = x;
    })
  );

  model: ModelState;
  model$ = this.modelQuery.select().pipe(
    tap(x => {
      this.model = x;
    })
  );

  mconfig: MconfigX;

  chart$ = this.chartQuery.select().pipe(
    tap(x => {
      this.mconfig = x.tiles[0].mconfig;
    })
  );

  constructor(
    private userQuery: UserQuery,
    private structQuery: StructQuery,
    private modelQuery: ModelQuery,
    private uiQuery: UiQuery,
    private chartQuery: ChartQuery
  ) {
    this.user$.subscribe();
    this.struct$.subscribe();
    this.model$.subscribe();
    this.chart$.subscribe();
  }

  makeEmptyMconfig(item: { model: ModelState }): MconfigX {
    let { model } = item;

    let emptyMconfig: MconfigX = {
      structId: model.structId,
      mconfigId: makeId(),
      queryId: makeId(),
      modelId: model.modelId,
      modelType: model.type,
      parentType: 'Chart',
      parentId: undefined,
      dateRangeIncludesRightSide: model.dateRangeIncludesRightSide,
      storePart: undefined,
      modelLabel: model.label,
      modelFilePath: model.filePath,
      malloyQueryStable: undefined,
      malloyQueryExtra: undefined,
      compiledQuery: undefined,
      select: [],
      sortings: [],
      fields: [],
      sorts: null,
      timezone: this.uiQuery.getValue().timezone,
      limit: 500,
      filters: [],
      extendedFilters: [],
      chart: makeCopy(DEFAULT_CHART),
      serverTs: 1
    };

    return emptyMconfig;
  }

  makeMconfig(): MconfigX {
    let mconfig: MconfigX = isDefined(this.mconfig.structId)
      ? {
          ...makeCopy(this.mconfig),
          mconfigId: makeId(),
          queryId: makeId(),
          serverTs: 1
        }
      : this.makeEmptyMconfig({ model: this.model });

    return mconfig;
  }
}
