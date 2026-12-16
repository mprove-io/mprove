import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'ava';
import fse from 'fs-extra';
import { prepareTest } from '#blockml/functions/top/prepare-test/prepare-test';
import type { RebuildStructPrep } from '#blockml/types/rebuild-struct-prep';
import { PROJECT_ENV_PROD } from '#common/constants/top';

test('ordinary path segments give stable IDs but only declarations affect ancestry', async t => {
  let dir: string = await fse.mkdtemp(join(tmpdir(), 'mprove-spaces-'));

  t.teardown(() => fse.remove(dir));

  let { structService, traceId, structId } = await prepareTest({
    caller: 'BuildSpace',
    func: 'build-spaces/build-space-full-titles',
    testId: 'space-hierarchy',
    testsDir: import.meta.dirname
  });

  let rebuild = (): Promise<RebuildStructPrep> =>
    structService.rebuildStructFromDirUnwrap({
      traceId: traceId,
      structId: structId,
      dir: dir,
      envId: PROJECT_ENV_PROD,
      evs: [],
      projectConnections: [],
      overrideTimezone: undefined
    });

  await fse.outputFile(`${dir}/mprove.yml`, 'mprove_dir: ./data\n');

  let root = `${dir}/data/spaces`;

  await fse.outputFile(
    `${root}/marketing/europe/europe.space`,
    'space: europe\n'
  );
  await fse.outputFile(
    `${root}/sales/regions/europe/europe.space`,
    'space: europe\naccess_roles: [team]\n'
  );
  await fse.outputFile(
    `${root}/sales/sales.space`,
    'space: sales\ntitle: Sales Team\naccess_roles: [sales, team]\n'
  );

  let before: RebuildStructPrep = await rebuild();

  t.deepEqual(before.errors, []);
  t.deepEqual(
    before.spaces.map(space => space.space),
    ['marketing.europe', 'sales', 'sales.regions.europe']
  );
  t.deepEqual(before.spaces[0].ancestorSpaces, []);
  t.is(before.spaces[0].fullTitle, 'Europe');
  t.deepEqual(before.spaces[2].ancestorSpaces, ['sales']);
  t.is(before.spaces[2].fullTitle, 'Sales Team - Europe');

  await fse.outputFile(
    `${root}/sales/regions/regions.space`,
    'space: regions\naccess_roles: [regional]\n'
  );

  let after: RebuildStructPrep = await rebuild();

  t.deepEqual(after.errors, []);
  t.is(after.spaces[3].space, before.spaces[2].space);
  t.deepEqual(after.spaces[3].ancestorSpaces, ['sales', 'sales.regions']);
  t.is(after.spaces[3].fullTitle, 'Sales Team - Regions - Europe');
  t.deepEqual(after.spaces[3].accessRolesCombined, [
    { role: 'team', isDirect: true },
    { role: 'regional', isDirect: false },
    { role: 'sales', isDirect: false }
  ]);

  await fse.remove(`${root}/sales/regions/regions.space`);

  let restored: RebuildStructPrep = await rebuild();

  t.deepEqual(restored.spaces, before.spaces);
});

test('validate only declaration paths and reject misplaced or incomplete files', async t => {
  let dir: string = await fse.mkdtemp(join(tmpdir(), 'mprove-space-errors-'));

  t.teardown(() => fse.remove(dir));

  let { structService, traceId, structId } = await prepareTest({
    caller: 'BuildSpace',
    func: 'extra/make-file-part-spaces',
    testId: 'space-hierarchy-errors',
    testsDir: import.meta.dirname
  });

  await fse.outputFile(`${dir}/mprove.yml`, 'mprove_dir: ./\n');
  await fse.ensureDir(`${dir}/spaces/Empty`);
  await fse.ensureDir(`${dir}/other/spaces/NotValidated`);
  await fse.outputFile(`${dir}/spaces/1bad/note.md`, 'note');
  await fse.outputFile(`${dir}/spaces/a.b/ok/ok.space`, 'space: ok\n');
  await fse.outputFile(`${dir}/spaces/a.b/other/other.space`, 'space: other\n');
  await fse.outputFile(
    `${dir}/spaces/missing/missing.space`,
    'title: Missing\n'
  );
  await fse.outputFile(`${dir}/spaces/empty/empty.space`, '');
  await fse.outputFile(`${dir}/spaces/spaces.space`, 'space: spaces\n');
  await fse.outputFile(`${dir}/other/spaces/a/a.space`, 'space: a\n');

  let result: RebuildStructPrep =
    await structService.rebuildStructFromDirUnwrap({
      traceId: traceId,
      structId: structId,
      dir: dir,
      envId: PROJECT_ENV_PROD,
      evs: [],
      projectConnections: [],
      overrideTimezone: undefined
    });

  t.deepEqual(result.spaces, []);
  t.deepEqual(result.errors.map(error => error.title).sort(), [
    'FILE_IS_EMPTY',
    'INVALID_SPACE_FOLDER_NAME',
    'MISSING_SPACE',
    'WRONG_SPACE_PLACEMENT',
    'WRONG_SPACE_PLACEMENT'
  ]);
  t.true(result.errors.some(error => error.message.includes('spaces/a.b')));
});
