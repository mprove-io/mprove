import { DestroyRef, inject, signal, type WritableSignal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  EMPTY,
  finalize,
  type MonoTypeOperatorFunction,
  of,
  switchMap,
  take
} from 'rxjs';
import { isDefined } from '#common/functions/is-defined/is-defined';
import type { ToBackendRunQueriesRequest } from '#common/types/backend/routes/queries/run-queries/run-queries-request';
import type { Query } from '#common/types/blockml/parts/query/query';
import { NavQuery, type NavState } from '#front/app/queries/nav.query';
import type { ApiService } from '#front/app/services/api.service';

type PendingAction = {
  isCancel: boolean;
  mconfigId?: string;
};

export class QueryAction {
  private readonly destroyRef: DestroyRef = inject(DestroyRef);

  private readonly navQuery: NavQuery = inject(NavQuery);

  readonly pending: WritableSignal<PendingAction> =
    signal<PendingAction>(undefined);

  private timeout: ReturnType<typeof setTimeout>;

  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.timeout));
  }

  track<T>(item: {
    isCancel: boolean;
    mconfigId?: string;
  }): MonoTypeOperatorFunction<T> {
    let { isCancel, mconfigId } = item;

    let pending: PendingAction = { isCancel: isCancel, mconfigId: mconfigId };

    const minimumMs = 1000;

    let started: number = performance.now();

    clearTimeout(this.timeout);

    this.pending.set(pending);

    let operator: MonoTypeOperatorFunction<T> = source =>
      source.pipe(
        take(1),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          if (this.destroyRef.destroyed || this.pending() !== pending) {
            return;
          }

          let remaining: number = minimumMs - (performance.now() - started);

          this.timeout = setTimeout(
            () => this.pending.set(undefined),
            remaining
          );
        })
      );

    return operator;
  }

  execute(item: {
    apiService: ApiService;
    mconfigId: string;
    query: Query;
    isCancel: boolean;
    isCancelAvailable?: boolean;
    update: (query: Query) => void;
  }): void {
    let { apiService, mconfigId, query, isCancel, isCancelAvailable, update } =
      item;

    let pending: PendingAction = this.pending();

    if (
      pending?.mconfigId === mconfigId ||
      isCancel !== (isCancelAvailable ?? query?.status === 'Running')
    ) {
      return;
    }

    let nav: NavState = this.navQuery.getValue();

    let payload: ToBackendRunQueriesRequest['input'] = {
      projectId: nav.projectId,
      repoId: nav.repoId,
      branchId: nav.branchId,
      envId: nav.envId,
      mconfigIds: [mconfigId]
    };

    apiService
      .req({
        route: isCancel
          ? 'api/ToBackendCancelQueries'
          : 'api/ToBackendRunQueries',
        payload: payload
      })
      .pipe(
        switchMap(resp => {
          if (resp.type !== 'Success') {
            return EMPTY;
          }

          if ('runningQueries' in resp.output) {
            let runningQuery: Query = resp.output.runningQueries[0];

            return isDefined(runningQuery)
              ? of({ ...runningQuery, sql: query.sql, data: query.data })
              : EMPTY;
          }

          let canceledQuery: Query = resp.output.queries[0];

          if (isDefined(canceledQuery)) {
            return of(canceledQuery);
          }

          // The query may have finished before the cancellation reached the server.
          return apiService
            .req({
              route: 'api/ToBackendGetQuery',
              payload: {
                projectId: nav.projectId,
                repoId: nav.repoId,
                branchId: nav.branchId,
                envId: nav.envId,
                mconfigId: mconfigId,
                queryId: query.queryId
              }
            })
            .pipe(
              switchMap(result =>
                result.type === 'Success' ? of(result.output.query) : EMPTY
              )
            );
        }),
        this.track({ isCancel: isCancel, mconfigId: mconfigId })
      )
      .subscribe(update);
  }
}
