import { Injectable } from '@angular/core';
import { type Observable, of, Subject } from 'rxjs';
import { tap } from 'rxjs/operators';
import { decodeFilePath } from '#common/functions/decode-file-path/decode-file-path';
import type { ToBackendGetFileOutput } from '#common/types/backend/routes/files/get-file/get-file-output';
import type { ToBackendGetFileRequest } from '#common/types/backend/routes/files/get-file/get-file-request';
import type { BuilderLeft } from '#common/types/front/builder/builder-left';
import { getFileIds } from '#front/app/functions/get-file-ids';
import type { ApiResponseForRoute } from '#front/app/types/api-response-for-route';
import { FileQuery, FileState } from '../queries/file.query';
import { NavQuery, NavState } from '../queries/nav.query';
import { RepoQuery, RepoState } from '../queries/repo.query';
import { StructQuery } from '../queries/struct.query';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class FileService {
  nav: NavState;
  nav$ = this.navQuery.select().pipe(
    tap(x => {
      this.nav = x;
    })
  );

  file: FileState;
  file$ = this.fileQuery.select().pipe(
    tap(x => {
      this.file = x;
    })
  );

  readonly secondFileRefresh$ = new Subject<void>();

  constructor(
    private fileQuery: FileQuery,
    private repoQuery: RepoQuery,
    private structQuery: StructQuery,
    private navQuery: NavQuery,
    private apiService: ApiService
  ) {
    this.file$.subscribe();
    this.nav$.subscribe();
  }

  getFile(item: {
    fileId: string;
    builderLeft: BuilderLeft;
  }): Observable<ApiResponseForRoute<'api/ToBackendGetFile'> | void> {
    let { fileId, builderLeft } = item;

    let repo: RepoState = this.repoQuery.getValue();

    let fileIds: string[] =
      builderLeft === 'Tree'
        ? getFileIds({ nodes: repo.nodes })
        : (builderLeft === 'ChangesToCommit'
            ? repo.changesToCommit
            : repo.changesToPush
          ).map(change => change.fileId);

    let fileNodeId: string =
      this.nav.projectId + '/' + decodeFilePath({ filePath: fileId });

    let fileName: string = fileNodeId.split('/').at(-1);

    if (fileIds.indexOf(fileId) < 0) {
      this.fileQuery.update({
        fileId: fileId,
        fileNodeId: fileNodeId,
        name: fileName,
        isMissing: true,
        isExist: false,
        originalContent: '',
        content: ''
      });

      return of(undefined);
    }

    let getFilePayload: ToBackendGetFileRequest['input'] = {
      projectId: this.nav.projectId,
      repoId: this.nav.repoId,
      branchId: this.nav.branchId,
      envId: this.nav.envId,
      fileNodeId: fileNodeId,
      builderLeft: builderLeft
    };

    return this.apiService
      .req({
        route: 'api/ToBackendGetFile',
        payload: getFilePayload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendGetFileOutput = resp.output;

          let repoState: RepoState = this.repoQuery.getValue();

          let newRepoState: RepoState = Object.assign(output.repo, <RepoState>{
            repoStatus: repoState.repoStatus // getFile does not use git fetch
          });

          this.repoQuery.update(newRepoState);

          this.structQuery.update(output.struct);

          this.navQuery.updatePart({
            needValidate: output.needValidate
          });

          this.fileQuery.update({
            originalContent: output.originalContent,
            content: output.content,
            name: fileName,
            fileId: fileId,
            fileNodeId: fileNodeId,
            isExist: output.isExist
          });
        })
      );
  }

  refreshSecondFile(): void {
    this.secondFileRefresh$.next();
  }
}
