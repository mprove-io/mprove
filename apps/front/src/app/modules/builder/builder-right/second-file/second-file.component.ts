import { Component } from '@angular/core';
import { combineLatest, EMPTY, type Observable } from 'rxjs';
import {
  distinctUntilChanged,
  map,
  startWith,
  switchMap
} from 'rxjs/operators';
import { encodeFilePath } from '#common/functions/encode-file-path/encode-file-path';
import type { ToBackendGetFileRequest } from '#common/types/backend/routes/files/get-file/get-file-request';
import { getFileItems } from '#front/app/functions/get-file-items';
import { FileAutosaveService } from '#front/app/modules/builder/file-autosave.service';
import type { FileState } from '#front/app/queries/file.query';
import { NavQuery, type NavState } from '#front/app/queries/nav.query';
import { RepoQuery } from '#front/app/queries/repo.query';
import { UiQuery } from '#front/app/queries/ui.query';
import { ApiService } from '#front/app/services/api.service';
import { SpinnerService } from '#front/app/services/spinner.service';

@Component({
  standalone: false,
  selector: 'm-second-file',
  templateUrl: './second-file.component.html'
})
export class SecondFileComponent {
  spinnerNameSecondFileLoad = 'SecondFileLoad';

  file$: Observable<FileState> = combineLatest([
    this.uiQuery.secondFileNodeId$,
    this.navQuery
      .select()
      .pipe(
        distinctUntilChanged(
          (a: NavState, b: NavState) =>
            a.projectId === b.projectId &&
            a.repoId === b.repoId &&
            a.branchId === b.branchId &&
            a.envId === b.envId
        )
      )
  ]).pipe(
    switchMap(([fileNodeId, nav]: [string, NavState]) => {
      if (!fileNodeId) {
        return EMPTY;
      }

      let isMissing: boolean =
        getFileItems({
          nodes: this.repoQuery.getValue().nodes
        }).findIndex(x => x.fileNodeId === fileNodeId) < 0;

      if (isMissing) {
        queueMicrotask(() => this.closeSecondFile());

        return EMPTY;
      }

      let payload: ToBackendGetFileRequest['input'] = {
        projectId: nav.projectId,
        repoId: nav.repoId,
        branchId: nav.branchId,
        envId: nav.envId,
        fileNodeId: fileNodeId,
        builderLeft: 'Tree'
      };

      return this.apiService
        .req({ route: 'api/ToBackendGetFile', payload: payload })
        .pipe(
          map((resp): FileState => {
            if (resp.type !== 'Success') {
              this.closeSecondFile();

              return undefined;
            }

            let parts: string[] = fileNodeId.split('/');

            let file: FileState = {
              name: parts.at(-1),
              fileId: encodeFilePath({ filePath: parts.slice(1).join('/') }),
              fileNodeId: fileNodeId,
              content: resp.output.content,
              originalContent: resp.output.originalContent,
              isExist: resp.output.isExist
            };

            return file;
          }),
          this.spinnerService.localTrack({
            name: this.spinnerNameSecondFileLoad
          }),
          startWith(undefined)
        );
    })
  );

  constructor(
    public autosave: FileAutosaveService,
    private spinnerService: SpinnerService,
    private uiQuery: UiQuery,
    private repoQuery: RepoQuery,
    private navQuery: NavQuery,
    private apiService: ApiService
  ) {}

  closeSecondFile() {
    this.uiQuery.updatePart({ secondFileNodeId: undefined });
  }
}
