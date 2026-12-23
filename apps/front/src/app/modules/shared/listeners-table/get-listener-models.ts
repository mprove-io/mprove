import { filter, map, type Observable } from 'rxjs';
import type { ToBackendGetModelsRequest } from '#common/types/backend/routes/models/get-models/get-models-request';
import type { Model } from '#common/types/blockml/parts/model/model';
import type { NavState } from '#front/app/queries/nav.query';
import type { ApiService } from '#front/app/services/api.service';

export function getListenerModels(item: {
  apiService: ApiService;
  nav: NavState;
  modelIds: string[];
}): Observable<Model[]> {
  let { apiService, nav, modelIds } = item;

  let payload: ToBackendGetModelsRequest['input'] = {
    projectId: nav.projectId,
    repoId: nav.repoId,
    branchId: nav.branchId,
    envId: nav.envId,
    filterByModelIds: modelIds
  };

  return apiService
    .req({
      route: 'api/ToBackendGetModels',
      payload: payload
    })
    .pipe(
      filter(resp => resp.type === 'Success'),
      map(resp => resp.output.models)
    );
}
