import { Injectable, signal } from '@angular/core';
import { Transaction } from '@codemirror/state';
import type { EditorView } from '@codemirror/view';
import { firstValueFrom, Subject } from 'rxjs';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { ToBackendSaveFileRequest } from '#common/types/backend/routes/files/save-file/save-file-request';
import { MemberQuery } from '#front/app/queries/member.query';
import { NavQuery, type NavState } from '#front/app/queries/nav.query';
import { RepoQuery } from '#front/app/queries/repo.query';
import { StructQuery } from '#front/app/queries/struct.query';
import { UiQuery } from '#front/app/queries/ui.query';
import { ApiService } from '#front/app/services/api.service';
import type { PlaceName } from '#front/app/services/place-name';
import type { ApiResponseForRoute } from '#front/app/types/api-response-for-route';

type FileEdit = {
  fileKey: string;
  content: string;
};

type PendingFile = {
  payload: ToBackendSaveFileRequest['input'];
  timer?: ReturnType<typeof setTimeout>;
  isFailed: boolean;
};

@Injectable()
export class FileAutosaveService {
  readonly edit$ = new Subject<FileEdit>();

  readonly isSaveFailed = signal(false);

  readonly isWaitingForSave = signal(false);

  private pending = new Map<string, PendingFile>();

  private openFile = new Map<PlaceName, FileEdit>();

  private active?: Promise<void>;

  constructor(
    private apiService: ApiService,
    private memberQuery: MemberQuery,
    private navQuery: NavQuery,
    private repoQuery: RepoQuery,
    private structQuery: StructQuery,
    private uiQuery: UiQuery
  ) {}

  private getFileKey(item: { fileNodeId: string }): string {
    let { fileNodeId } = item;

    let nav: NavState = this.navQuery.getValue();

    let fileKey: string = JSON.stringify([
      nav.projectId,
      nav.repoId,
      nav.branchId,
      nav.envId,
      fileNodeId
    ]);

    return fileKey;
  }

  isPending(item: { fileNodeId: string }): boolean {
    let { fileNodeId } = item;

    let isPending: boolean = this.pending.has(
      this.getFileKey({ fileNodeId: fileNodeId })
    );

    return isPending;
  }

  isOpen(item: { placeName: PlaceName; fileKey: string }): boolean {
    let { placeName, fileKey } = item;

    let isOpen: boolean = this.openFile.get(placeName)?.fileKey === fileKey;

    return isOpen;
  }

  open(item: {
    placeName: PlaceName;
    fileNodeId: string;
    content: string;
  }): string {
    let { placeName, fileNodeId, content } = item;

    let fileKey: string = this.getFileKey({ fileNodeId: fileNodeId });

    // The other editor may have saved while this file was loading.
    let peer: FileEdit = this.openFile.get(
      placeName === 'Right' ? 'Main' : 'Right'
    );

    let current: string =
      this.pending.get(fileKey)?.payload.content ??
      (peer?.fileKey === fileKey ? peer.content : content);

    this.openFile.set(placeName, { fileKey: fileKey, content: current });

    return current;
  }

  close(item: { placeName: PlaceName }) {
    let { placeName } = item;

    this.openFile.delete(placeName);
  }

  edit(item: { placeName: PlaceName; fileNodeId: string; content: string }) {
    let { placeName, fileNodeId, content } = item;

    let nav: NavState = this.navQuery.getValue();

    let fileKey: string = this.getFileKey({ fileNodeId: fileNodeId });

    if (
      !fileNodeId ||
      !this.isOpen({ placeName: placeName, fileKey: fileKey }) ||
      nav.repoType === 'production' ||
      !this.memberQuery.getValue().isEditor
    ) {
      return;
    }

    clearTimeout(this.pending.get(fileKey)?.timer);

    let file: PendingFile = {
      payload: {
        projectId: nav.projectId,
        repoId: nav.repoId,
        branchId: nav.branchId,
        envId: nav.envId,
        fileNodeId: fileNodeId,
        content: content
      },
      isFailed: false
    };

    this.pending.set(fileKey, file);

    file.timer = setTimeout(() => {
      file.timer = undefined;

      void this.drain();
    }, 350);

    this.updateStatus();

    this.openFile.forEach(open => {
      if (open.fileKey === fileKey) {
        open.content = content;
      }
    });

    this.edit$.next({ fileKey: fileKey, content: content });
  }

  // Apply just the changed span so the peer's selection maps through the edit.
  mirror(item: { view: EditorView; content: string }) {
    let { view, content } = item;

    if (!view) {
      return;
    }

    let old: string = view.state.doc.toString();

    if (old === content) {
      return;
    }

    let from = 0;

    while (old[from] === content[from]) {
      from++;
    }

    let to = old.length;

    let end = content.length;

    while (to > from && end > from && old[to - 1] === content[end - 1]) {
      to--;
      end--;
    }

    view.dispatch({
      changes: { from: from, to: to, insert: content.slice(from, end) },
      annotations: Transaction.addToHistory.of(false)
    });
  }

  blockUnsavedAction(): boolean {
    let isBlocked = this.pending.size > 0;

    if (isBlocked) {
      void this.flush();
    }

    return isBlocked;
  }

  async flush(): Promise<boolean> {
    this.isWaitingForSave.set(this.pending.size > 0);

    this.pending.forEach(file => {
      clearTimeout(file.timer);

      file.timer = undefined;
      file.isFailed = false;
    });

    this.updateStatus();

    await this.drain();

    let isSaved = this.pending.size === 0;

    this.isWaitingForSave.set(false);

    return isSaved;
  }

  private updateStatus() {
    this.isSaveFailed.set(
      Array.from(this.pending.values()).some(file => file.isFailed)
    );

    let isPending = this.pending.size > 0;

    if (this.uiQuery.getValue().needSave !== isPending) {
      this.uiQuery.updatePart({ needSave: isPending });
    }
  }

  private async drain(): Promise<void> {
    if (isDefined(this.active)) {
      await this.active;

      return;
    }

    this.active = this.saveReadyFiles();

    try {
      await this.active;
    } finally {
      this.active = undefined;
    }
  }

  private async saveReadyFiles(): Promise<void> {
    while (this.pending.size > 0) {
      let entry: [string, PendingFile] = Array.from(this.pending).find(
        ([, x]) => isUndefined(x.timer) && !x.isFailed
      );

      if (isUndefined(entry)) {
        break;
      }

      let [fileKey, file] = entry;

      let { payload } = file;

      try {
        let response: ApiResponseForRoute<'api/ToBackendSaveFile'> =
          await firstValueFrom(
            this.apiService.req({
              route: 'api/ToBackendSaveFile',
              payload: payload
            })
          );

        if (response.type !== 'Success') {
          file.isFailed = true;
        } else {
          let nav: NavState = this.navQuery.getValue();

          if (
            nav.projectId === payload.projectId &&
            nav.repoId === payload.repoId &&
            nav.branchId === payload.branchId &&
            nav.envId === payload.envId
          ) {
            this.repoQuery.update(response.output.repo);
            this.structQuery.update(response.output.struct);
            this.navQuery.updatePart({
              needValidate: response.output.needValidate
            });
          }

          // A newer edit may have replaced this snapshot while saving.
          let latest: PendingFile = this.pending.get(fileKey);

          if (latest === file) {
            this.pending.delete(fileKey);
          }
        }
      } catch {
        file.isFailed = true;
      }

      this.updateStatus();
    }
  }
}
