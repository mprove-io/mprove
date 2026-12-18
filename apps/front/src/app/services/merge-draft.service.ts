import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import type { MergeDraft } from '#common/types/backend/parts/merge-draft/merge-draft';
import type { ToBackendMergeRepoOutput } from '#common/types/backend/routes/repos/merge-repo/merge-repo-output';
import { NavQuery } from '#front/app/queries/nav.query';
import { RepoQuery } from '#front/app/queries/repo.query';
import { StructQuery } from '#front/app/queries/struct.query';
import { UserQuery } from '#front/app/queries/user.query';

export type PendingMerge = { key: string; draft: MergeDraft };

@Injectable({ providedIn: 'root' })
export class MergeDraftService {
  readonly pending = new BehaviorSubject<PendingMerge>(undefined);

  constructor(
    private userQuery: UserQuery,
    private repoQuery: RepoQuery,
    private structQuery: StructQuery,
    private navQuery: NavQuery
  ) {}

  key(item: { projectId: string; repoId: string; branchId: string }): string {
    let { projectId, repoId, branchId } = item;

    let key: string = `merge:${this.userQuery.getValue().userId}:${projectId}:${repoId}:${branchId}`;

    return key;
  }

  apply(item: { key: string; output: ToBackendMergeRepoOutput }) {
    let { key, output } = item;

    if (output.isPreview === true) {
      let { branch, isRemote, isPull } = output.mergeDraft.data;

      sessionStorage.setItem(
        key,
        JSON.stringify({ branch: branch, isRemote: isRemote, isPull: isPull })
      );

      this.pending.next({ key: key, draft: output.mergeDraft });

      return;
    }

    sessionStorage.removeItem(key);

    if (this.pending.value?.key === key) {
      this.pending.next(undefined);
    }

    this.repoQuery.update(output.repo);
    this.structQuery.update(output.struct);
    this.navQuery.updatePart({ needValidate: output.needValidate });

    if (output.repo.mergeNotice) {
      window.alert(output.repo.mergeNotice);
    }
  }
}
