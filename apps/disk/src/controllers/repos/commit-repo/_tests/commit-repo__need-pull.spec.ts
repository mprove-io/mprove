import test from 'ava';
import { BRANCH_MAIN } from '#common/constants/top';

import { makeId } from '#common/functions/make-id/make-id';
import type { BaseProject } from '#common/types/backend/parts/project/base-project';
import type { ToDiskGetCatalogNodesRequest } from '#common/types/disk/routes/catalogs/get-catalog-nodes/get-catalog-nodes-request';
import type { ToDiskCreateFileRequest } from '#common/types/disk/routes/files/create-file/create-file-request';
import type { ToDiskSaveFileRequest } from '#common/types/disk/routes/files/save-file/save-file-request';
import type { ToDiskCreateOrgRequest } from '#common/types/disk/routes/orgs/create-org/create-org-request';
import type { ToDiskCreateProjectRequest } from '#common/types/disk/routes/projects/create-project/create-project-request';
import type { ToDiskCommitRepoRequest } from '#common/types/disk/routes/repos/commit-repo/commit-repo-request';
import type { ToDiskCommitRepoResponse } from '#common/types/disk/routes/repos/commit-repo/commit-repo-response';
import type { ToDiskCreateDevRepoRequest } from '#common/types/disk/routes/repos/create-dev-repo/create-dev-repo-request';
import type { ToDiskPushRepoRequest } from '#common/types/disk/routes/repos/push-repo/push-repo-request';
import type { ProjectLt } from '#common/types/shared/st-lt/projects/project-lt';
import type { ProjectSt } from '#common/types/shared/st-lt/projects/project-st';
import { logToConsoleDisk } from '#disk/functions/top/log-to-console-disk/log-to-console-disk';
import { prepareTest } from '#disk/functions/top/prepare-test/prepare-test';

let testId = 'disk-commit-repo__need-pull';

let traceId = testId;
let orgId = testId;
let projectId = makeId();
let projectName = 'p1';

test('1', async t => {
  let resp: ToDiskCommitRepoResponse;

  let wLogger;
  let configService;

  try {
    let { messageService, diskTabService, logger, cs } =
      await prepareTest(orgId);
    wLogger = logger;
    configService = cs;

    let createOrgRequest: ToDiskCreateOrgRequest = {
      operation: 'createOrg',
      traceId: traceId,
      input: {
        orgId: orgId
      }
    };

    let projectSt: ProjectSt = {
      name: projectName
    };

    let projectLt: ProjectLt = {
      defaultBranch: BRANCH_MAIN,
      gitUrl: undefined,
      publicKey: undefined,
      privateKey: undefined,
      publicKeyEncrypted: undefined,
      privateKeyEncrypted: undefined,
      passPhrase: undefined
    };

    let baseProject: BaseProject = {
      orgId: orgId,
      projectId: projectId,
      remoteType: 'Managed',
      st: diskTabService.encrypt({ data: projectSt }),
      lt: diskTabService.encrypt({ data: projectLt })
    };

    let createProjectRequest: ToDiskCreateProjectRequest = {
      operation: 'createProject',
      traceId: traceId,
      input: {
        baseProject: baseProject,
        devRepoId: 'r1',
        userAlias: 'u1'
      }
    };

    let createDevRepoRequest: ToDiskCreateDevRepoRequest = {
      operation: 'createDevRepo',
      traceId: traceId,
      input: {
        baseProject: baseProject,
        devRepoId: 'r2'
      }
    };

    let r1_master_saveFileRequest: ToDiskSaveFileRequest = {
      operation: 'saveFile',
      traceId: traceId,
      input: {
        readFiles: false,
        baseProject: baseProject,
        repoId: 'r1',
        branch: BRANCH_MAIN,
        fileNodeId: `${projectId}/readme.md`,
        content: '1',
        userAlias: 'u1'
      }
    };

    let r1_master_commitRepoRequest: ToDiskCommitRepoRequest = {
      operation: 'commitRepo',
      traceId: traceId,
      input: {
        baseProject: baseProject,
        repoId: 'r1',
        branch: BRANCH_MAIN,
        userAlias: 'u1',
        commitMessage: 'r1-commitMessage'
      }
    };

    let r1_master_pushRepoRequest: ToDiskPushRepoRequest = {
      operation: 'pushRepo',
      traceId: traceId,
      input: {
        baseProject: baseProject,
        repoId: 'r1',
        branch: BRANCH_MAIN,
        userAlias: 'u1'
      }
    };

    let getCatalogNodesRequest: ToDiskGetCatalogNodesRequest = {
      operation: 'getCatalogNodes',
      traceId: traceId,
      input: {
        baseProject: baseProject,
        repoId: 'r2',
        branch: BRANCH_MAIN,
        isFetch: true
      }
    };

    let r2_master_createFileRequest: ToDiskCreateFileRequest = {
      operation: 'createFile',
      traceId: traceId,
      input: {
        readFiles: false,
        baseProject: baseProject,
        repoId: 'r2',
        branch: BRANCH_MAIN,
        fileName: 's.view',
        parentNodeId: `${projectId}/`,
        userAlias: 'u2'
      }
    };

    let r2_master_commitRepoRequest: ToDiskCommitRepoRequest = {
      operation: 'commitRepo',
      traceId: traceId,
      input: {
        baseProject: baseProject,
        repoId: 'r2',
        branch: BRANCH_MAIN,
        userAlias: 'u2',
        commitMessage: 'r2-commitMessage'
      }
    };

    await messageService.processRequest({ request: createOrgRequest });
    await messageService.processRequest({ request: createProjectRequest });
    await messageService.processRequest({ request: createDevRepoRequest });

    await messageService.processRequest({ request: r1_master_saveFileRequest });
    await messageService.processRequest({
      request: r1_master_commitRepoRequest
    });
    await messageService.processRequest({ request: r1_master_pushRepoRequest });

    // Commit uses the local origin ref, so fetch r1's push without pulling it.
    await messageService.processRequest({ request: getCatalogNodesRequest });

    await messageService.processRequest({
      request: r2_master_createFileRequest
    });

    resp = await messageService.processRequest({
      request: r2_master_commitRepoRequest
    });
  } catch (e) {
    logToConsoleDisk({
      log: e,
      logLevel: 'Error',
      logger: wLogger,
      cs: configService
    });
  }

  t.is(resp.type, 'Success');

  if (resp.type !== 'Success') {
    return;
  }

  t.is(resp.output.repo.repoStatus, 'NeedPull');
});
