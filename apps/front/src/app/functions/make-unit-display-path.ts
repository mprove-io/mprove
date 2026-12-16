import {
  MPROVE_CONFIG_DIR_DOT_SLASH,
  MPROVE_USERS_FOLDER
} from '#common/constants/top';
import { EMPTY_SPACE_NAME } from '#common/constants/top-front';
import { getUnitFolderPath } from '#common/functions/get-unit-folder-path/get-unit-folder-path';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isDefinedAndNotEmpty } from '#common/functions/is-defined-and-not-empty/is-defined-and-not-empty';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { FileExtension } from '#common/types/blockml/parts/file/file-extension';
import type { Space } from '#common/types/blockml/parts/space';

export function makeUnitDisplayPath(item: {
  projectId: string;
  mproveDirValue: string;
  userAlias: string;
  selectedSpace: string;
  unitId: string;
  filePath: string;
  unitSpace: string;
  extension: FileExtension;
  spaces: Space[];
}) {
  let {
    projectId,
    mproveDirValue,
    userAlias,
    selectedSpace,
    unitId,
    filePath,
    unitSpace,
    extension,
    spaces
  } = item;

  let normalizedSelectedSpace = isUndefined(selectedSpace)
    ? EMPTY_SPACE_NAME
    : selectedSpace;

  let normalizedUnitSpace = isUndefined(unitSpace)
    ? EMPTY_SPACE_NAME
    : unitSpace;

  if (
    isDefinedAndNotEmpty(filePath) &&
    normalizedSelectedSpace === normalizedUnitSpace
  ) {
    return makeDisplayPath({ filePath: filePath });
  }

  let parentNodeId = makeUserUnitsParentNodeId({
    projectId: projectId,
    mproveDirValue: mproveDirValue,
    userAlias: userAlias
  });

  if (normalizedSelectedSpace !== EMPTY_SPACE_NAME) {
    let selectedSpace = spaces.find(x => x.space === normalizedSelectedSpace);

    if (isDefined(selectedSpace)) {
      parentNodeId = selectedSpace.filePath.split('/').slice(0, -1).join('/');
    }
  }

  if (isUndefined(parentNodeId)) {
    return '';
  }

  let unitFolder: string;

  if (extension === '.chart') {
    unitFolder = 'charts';
  }

  if (extension === '.report') {
    unitFolder = 'reports';
  }

  if (extension === '.dashboard') {
    unitFolder = 'dashboards';
  }

  let folderPath: string = getUnitFolderPath({
    parentNodeId: parentNodeId,
    targetFolder: unitFolder,
    spaces: spaces
  });

  return makeDisplayPath({
    filePath: `${folderPath}/${unitId}${extension}`
  });
}

function makeUserUnitsParentNodeId(item: {
  projectId: string;
  mproveDirValue: string;
  userAlias: string;
}) {
  let { projectId, mproveDirValue, userAlias } = item;

  let mdir = mproveDirValue;

  let hasDotSlashPrefix =
    mdir.length > 2 && mdir.substring(0, 2) === MPROVE_CONFIG_DIR_DOT_SLASH;

  if (hasDotSlashPrefix) {
    mdir = mdir.substring(2);
  }

  if (mproveDirValue === MPROVE_CONFIG_DIR_DOT_SLASH) {
    return `${projectId}/${MPROVE_USERS_FOLDER}/${userAlias}`;
  }

  if (mdir !== '') {
    return `${projectId}/${mdir}/${MPROVE_USERS_FOLDER}/${userAlias}`;
  }

  return `${projectId}/${MPROVE_USERS_FOLDER}/${userAlias}`;
}

function makeDisplayPath(item: { filePath: string }) {
  let { filePath } = item;

  let parts = filePath.split('/');

  parts.shift();

  return parts.join(' / ');
}
