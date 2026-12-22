import type { ConfigService } from '@nestjs/config';
import { Result } from '@praha/byethrow';
import { and, eq } from 'drizzle-orm';
import type { BackendConfig } from '#backend/config/backend-config';
import {
  type BranchTab,
  branchesTable
} from '#backend/drizzle/postgres/tables/branches';
import type { MemberTab } from '#backend/drizzle/postgres/tables/members';
import {
  type ProjectTab,
  projectsTable
} from '#backend/drizzle/postgres/tables/projects';
import type { UserTab } from '#backend/drizzle/postgres/tables/users';
import { checkRepoId } from '#backend/functions/check-repo-id/check-repo-id';
import { getEnvCheckExistsAndAccess } from '#backend/functions/db/envs/get-env-check-exists-and-access/get-env-check-exists-and-access';
import { getMemberCheckIsEditor } from '#backend/functions/db/members/get-member-check-is-editor/get-member-check-is-editor';
import { makeMergeDraftFullId } from '#backend/functions/db/merge-drafts/make-merge-draft-full-id/make-merge-draft-full-id';
import { checkProjectIsNotRestricted } from '#backend/functions/db/projects/check-project-is-not-restricted/check-project-is-not-restricted';
import type { DbService } from '#backend/services/db/db.service';
import type { AuthorizeMergeError } from '#backend/types/function-errors/authorize-merge-error';
import { PROD_REPO_ID } from '#common/constants/top';
import { isDefined } from '#common/functions/is-defined/is-defined';
import type { BackendInvalidRequestError } from '#common/types/backend/errors/backend-invalid-request-error';
import type { BackendMergeDraftDoesNotExistError } from '#common/types/backend/errors/backend-merge-draft-does-not-exist-error';

export type MergeContext = {
  branch: BranchTab;
  project: ProjectTab;
  userMember: MemberTab;
  user: UserTab;
  envId: string;
  traceId: string;
  sourceRepoId: string;
  sourceBranchId: string;
  isSourceRemote: boolean;
  isPull: boolean;
  mergeDraftFullId: string;
};

export async function authorizeMerge(item: {
  revision?: string;
  db: DbService;
  cs: ConfigService<BackendConfig>;
  projectId: string;
  repoId: string;
  branchId: string;
  envId: string;
  theirBranchId: string;
  isTheirBranchRemote: boolean;
  isPull: boolean;
  traceId: string;
  user: UserTab;
}): Result.ResultAsync<MergeContext, AuthorizeMergeError> {
  return Result.pipe(
    Result.succeed(item),
    Result.andThrough(v =>
      v.isPull && (!v.isTheirBranchRemote || v.theirBranchId !== v.branchId)
        ? Result.fail<BackendInvalidRequestError>({
            code: 'BACKEND_INVALID_REQUEST',
            displayData: []
          })
        : Result.succeed()
    ),
    Result.bind('repoType', v =>
      checkRepoId({
        repoId: v.repoId,
        userId: v.user.userId,
        projectId: v.projectId,
        allowProdRepo: v.isPull,
        db: v.db
      })
    ),
    Result.andThrough(v =>
      !v.isPull && v.repoType === 'session'
        ? Result.fail({ code: 'BACKEND_SESSION_BRANCH_CANNOT_BE_MERGED' })
        : Result.succeed()
    ),
    Result.bind('project', v =>
      v.db.projects.findFirstCheckExists({
        where: eq(projectsTable.projectId, v.projectId)
      })
    ),
    Result.bind('userMember', v =>
      getMemberCheckIsEditor({
        projectId: v.projectId,
        memberId: v.user.userId,
        db: v.db
      })
    ),
    Result.andThrough(v =>
      checkProjectIsNotRestricted({
        projectId: v.projectId,
        userMember: v.userMember,
        repoId: v.repoId,
        cs: v.cs
      })
    ),
    Result.bind('branch', v =>
      v.db.branches.findFirst({
        where: and(
          eq(branchesTable.projectId, v.projectId),
          eq(branchesTable.repoId, v.repoId),
          eq(branchesTable.branchId, v.branchId)
        )
      })
    ),
    Result.bind('theirBranchRepoId', v =>
      Result.succeed(v.isTheirBranchRemote === true ? PROD_REPO_ID : v.repoId)
    ),
    Result.bind('sourceBranch', async v =>
      v.isPull
        ? Result.succeed(undefined)
        : v.db.branches.findFirst({
            where: and(
              eq(branchesTable.projectId, v.projectId),
              eq(branchesTable.repoId, v.theirBranchRepoId),
              eq(branchesTable.branchId, v.theirBranchId)
            )
          })
    ),
    Result.andThrough(v => {
      let isSourceMissing = !v.isPull && !v.sourceBranch;

      if (v.branch && !isSourceMissing) {
        return Result.succeed();
      }

      // Branch deletion already removes its drafts in the same DB transaction.
      return isDefined(v.revision)
        ? Result.fail<BackendMergeDraftDoesNotExistError>({
            code: 'BACKEND_MERGE_DRAFT_DOES_NOT_EXIST',
            reason: v.branch
              ? 'sourceMissing'
              : isSourceMissing
                ? 'bothMissing'
                : 'targetMissing'
          })
        : Result.fail({ code: 'BACKEND_BRANCH_DOES_NOT_EXIST' });
    }),
    Result.andThrough(v =>
      getEnvCheckExistsAndAccess({
        db: v.db,
        projectId: v.projectId,
        envId: v.envId,
        member: v.userMember
      })
    ),
    Result.map(
      (v): MergeContext => ({
        branch: v.branch,
        project: v.project,
        userMember: v.userMember,
        user: v.user,
        envId: v.envId,
        traceId: v.traceId,
        sourceRepoId: v.theirBranchRepoId,
        sourceBranchId: v.theirBranchId,
        isSourceRemote: v.isTheirBranchRemote,
        isPull: v.isPull,
        mergeDraftFullId: makeMergeDraftFullId({
          projectId: v.projectId,
          targetRepoId: v.repoId,
          targetBranchId: v.branchId,
          sourceRepoId: v.theirBranchRepoId,
          sourceBranchId: v.theirBranchId,
          isSourceRemote: v.isTheirBranchRemote,
          userId: v.user.userId
        })
      })
    )
  );
}
