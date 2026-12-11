import { Injectable } from '@angular/core';
import {
  type ActivatedRouteSnapshot,
  createUrlTreeFromSnapshot,
  RedirectCommand,
  type UrlTree
} from '@angular/router';
import {
  PARAMETER_BRANCH_ID,
  PARAMETER_ENV_ID,
  PARAMETER_PROJECT_ID,
  PARAMETER_REPO_ID,
  PATH_NEW_SESSION,
  PATH_SESSION
} from '#common/constants/top';
import type { ProjectExplorerSessionLink } from '#common/types/backend/parts/project-explorer-session-link';
import { UiQuery } from '#front/app/queries/ui.query';

@Injectable({ providedIn: 'root' })
export class ExplorerEntryResolver {
  constructor(private uiQuery: UiQuery) {}

  resolve(route: ActivatedRouteSnapshot): RedirectCommand {
    let { params, queryParams, fragment } = route;

    let link: ProjectExplorerSessionLink = this.uiQuery
      .getValue()
      .projectExplorerSessionLinks?.find(
        link => link.projectId === params[PARAMETER_PROJECT_ID]
      );

    let commands: string[] =
      link?.sessionId &&
      link.repoId === params[PARAMETER_REPO_ID] &&
      link.branchId === params[PARAMETER_BRANCH_ID] &&
      link.envId === params[PARAMETER_ENV_ID]
        ? [PATH_SESSION, link.sessionId]
        : [PATH_NEW_SESSION];

    let url: UrlTree = createUrlTreeFromSnapshot(
      route,
      commands,
      queryParams,
      fragment
    );

    let redirect = new RedirectCommand(url);

    return redirect;
  }
}
