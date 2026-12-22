import { type ChildProcess, execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isMergeChange } from '#common/functions/is-merge-change/is-merge-change';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import {
  type MergeFileStateOutput,
  mergeFileState
} from '#common/functions/merge-file-state/merge-file-state';
import type { MergeDraftCloseReason } from '#common/types/disk/parts/repo/merge-draft-close-reason';
import type { MergeEdit } from '#common/types/disk/parts/repo/merge-edit';
import type { MergeFile } from '#common/types/disk/parts/repo/merge-file';
import type { MergeVersion } from '#common/types/disk/parts/repo/merge-version';

export class MergeGit {
  constructor(private cwd: string) {}

  // Plumbing commands need byte-exact stdin/stdout, including NUL-delimited paths.
  run(item: {
    args: string[];
    input?: string;
    index?: string;
    allowConflict?: boolean;
    rejectDiagnostics?: boolean;
  }): Promise<Buffer> {
    let { args, input, index, allowConflict, rejectDiagnostics } = item;

    let result: Promise<Buffer> = new Promise((resolve, reject) => {
      let child: ChildProcess = execFile(
        'git',
        args,
        {
          cwd: this.cwd,
          encoding: 'buffer',
          maxBuffer: 64 * 1024 * 1024,
          env: index ? { ...process.env, GIT_INDEX_FILE: index } : process.env
        },
        (error, stdout, stderr) => {
          if (rejectDiagnostics && stderr.length > 0) {
            reject(new Error('Git could not verify the merge snapshot'));

            return;
          }

          if (
            error &&
            !(
              allowConflict &&
              error.code === 1 &&
              stdout.indexOf(0) < stdout.length - 1
            )
          ) {
            reject(error);
          } else {
            resolve(stdout);
          }
        }
      );

      child.stdin.on('error', reject);
      child.stdin.end(input);
    });

    return result;
  }

  async integrated(item: {
    commits: string[];
    target: string;
  }): Promise<string[]> {
    let { commits, target } = item;

    let integrated: string[] = [];

    for (let i = 0; i < commits.length; i++) {
      try {
        await this.run({
          args: ['merge-base', '--is-ancestor', commits[i], target]
        });

        integrated.push(commits[i]);
      } catch {
        // A missing or unrelated object is not proof the draft was integrated.
      }
    }

    return integrated;
  }

  async hasSnapshot(item: {
    target: string;
    source: string;
  }): Promise<boolean> {
    let { target, source } = item;

    let objects: Buffer = await this.run({
      args: ['cat-file', '--batch-check=%(objecttype)'],
      input: `${target}\n${source}\n`,
      rejectDiagnostics: true
    });

    let types: string[] = objects.toString().trim().split('\n');

    if (
      types.includes(`${target} missing`) ||
      types.includes(`${source} missing`)
    ) {
      return false;
    }

    if (types.length !== 2 || types.some(type => type !== 'commit')) {
      throw new Error('Unexpected Git snapshot response');
    }

    return true;
  }

  private async isAncestor(item: {
    previous: string;
    current: string;
  }): Promise<boolean> {
    let { previous, current } = item;

    if (previous === current) {
      return true;
    }

    try {
      await this.run({
        args: ['merge-base', '--is-ancestor', previous, current],
        rejectDiagnostics: true
      });

      return true;
    } catch (error) {
      // Only status 1 means non-ancestry; any other failure is retryable.
      if (!(error instanceof Error) || !('code' in error) || error.code !== 1) {
        throw error;
      }

      return false;
    }
  }

  async draftCloseReason(item: {
    target: string;
    source: string;
    targetRef: string;
    sourceRef: string;
  }): Promise<MergeDraftCloseReason> {
    let { target, source, targetRef, sourceRef } = item;

    let refs: Buffer = await this.run({
      args: [
        'for-each-ref',
        '--format=%(refname) %(objectname)',
        'refs/heads',
        'refs/remotes'
      ],
      rejectDiagnostics: true
    });

    let branches: Map<string, string> = new Map();

    refs
      .toString()
      .trim()
      .split('\n')
      .forEach(line => {
        let [ref, commit] = line.split(' ');

        branches.set(ref, commit);
      });

    let currentTarget: string = branches.get(targetRef);

    let currentSource: string = branches.get(sourceRef);

    if (!currentTarget) {
      return currentSource ? 'targetMissing' : 'bothMissing';
    }

    if (!currentSource) {
      return 'sourceMissing';
    }

    if (!(await this.hasSnapshot({ target: target, source: source }))) {
      return 'snapshotMissing';
    }

    if (await this.isAncestor({ previous: source, current: currentTarget })) {
      return 'integrated';
    }

    let isSourceValid: boolean = await this.isAncestor({
      previous: source,
      current: currentSource
    });

    let isTargetValid: boolean = await this.isAncestor({
      previous: target,
      current: currentTarget
    });

    if (isSourceValid && isTargetValid) {
      return undefined;
    }

    let shallow: Buffer = await this.run({
      args: ['rev-parse', '--is-shallow-repository']
    });

    let depthLimited: string = shallow.toString().trim();

    if (depthLimited !== 'false') {
      throw new Error('Cannot verify history in a shallow repository');
    }

    if (!isTargetValid) {
      return isSourceValid ? 'targetHistoryMismatch' : 'bothHistoriesMismatch';
    }

    return 'sourceHistoryMismatch';
  }

  async listPaths(item: { commit: string }): Promise<string[]> {
    let { commit } = item;

    let list: Buffer = await this.run({
      args: ['ls-tree', '-rz', '--name-only', commit]
    });

    let paths: string[] = list.toString().split('\0').filter(Boolean);

    return paths;
  }

  async snapshot(item: {
    target: string;
    source: string;
    tree?: string;
    conflicts?: string[];
    editPaths?: string[];
    path?: string;
    validate?: boolean;
    excludePaths?: string[];
  }): Promise<MergeFile[]> {
    let {
      target,
      source,
      tree,
      conflicts = [],
      editPaths,
      path,
      validate,
      excludePaths
    } = item;

    let edited: Set<string> = new Set(editPaths);

    let excluded: Set<string> = new Set(excludePaths);

    let files: Map<string, MergeFile> = new Map(
      conflicts.map(path => [path, { path: path, isConflict: true }])
    );

    let versions: Map<string, MergeVersion[]> = new Map();

    let sides: ('target' | 'source' | 'initial')[] = ['target'];

    if (!validate) {
      sides.push('source');
    }

    if (tree) {
      sides.push('initial');
    }

    let refs = { target: target, source: source, initial: tree };

    if (isDefined(path) && /(^|\/)\.{0,2}(\/|$)|\0/.test(path)) {
      return [];
    }

    let lists: Buffer[] = await Promise.all(
      sides.map(side =>
        this.run({
          args: [
            '--literal-pathspecs',
            'ls-tree',
            '-rz',
            refs[side],
            '--',
            ...(isDefined(path) ? [path] : [])
          ]
        })
      )
    );

    lists.forEach((list, i) => {
      list
        .toString()
        .split('\0')
        .filter(Boolean)
        .forEach(entry => {
          let tab: number = entry.indexOf('\t');

          let entryPath: string = entry.slice(tab + 1);

          if (isDefined(path) && entryPath !== path) {
            return;
          }

          if (excluded.has(entryPath)) {
            return;
          }

          let [mode, , oid] = entry.slice(0, tab).split(' ');

          let file: MergeFile = files.get(entryPath) ?? {
            path: entryPath,
            isConflict: false
          };

          let version: MergeVersion = { mode: mode, oid: oid };

          file[sides[i]] = version;
          files.set(entryPath, file);
        });
    });

    files.forEach(file => {
      // Outside the persisted overlay the merge result equals the target.
      if (!tree) {
        file.initial = file.target;
      }

      if (
        !validate &&
        isUndefined(path) &&
        !edited.has(file.path) &&
        !isMergeChange({ file: file })
      ) {
        return;
      }

      let candidates: MergeVersion[] = validate
        ? [file.initial]
        : [file.target, file.source, file.initial];

      candidates.forEach(version => {
        if (version?.mode.startsWith('100')) {
          let { oid } = version;

          let matches: MergeVersion[] = versions.get(oid) ?? [];

          matches.push(version);
          versions.set(oid, matches);
        }
      });

      if (validate) {
        delete file.target;
      }
    });

    if (versions.size) {
      let batch: Buffer = await this.run({
        args: ['cat-file', '--batch'],
        input: `${Array.from(versions.keys()).join('\n')}\n`
      });

      let offset = 0;

      versions.forEach((matches, oid) => {
        let end: number = batch.indexOf(10, offset);

        let [hash, kind, size] = batch
          .toString('ascii', offset, end)
          .split(' ');

        if (hash !== oid || kind !== 'blob') {
          throw new Error('Merge blob unavailable');
        }

        offset = end + 1 + Number(size);

        let bytes: Buffer = batch.subarray(end + 1, offset);

        offset++;

        let text: string = bytes.toString();

        if (bytes.indexOf(0) < 0 && Buffer.from(text).equals(bytes)) {
          matches.forEach(version => {
            version.content = text;
          });
        }
      });
    }

    let result: MergeFile[] = Array.from(files.values());

    result.forEach(file => {
      if (file.isConflict && file.initial?.content != null) {
        file.initial.content = file.initial.content
          .split(`<<<<<<< ${target}`)
          .join('<<<<<<< Current')
          .split(`>>>>>>> ${source}`)
          .join('>>>>>>> Incoming');
      }
    });

    return result;
  }

  async resolve(item: {
    tree: string;
    files: MergeFile[];
    edits: MergeEdit[];
  }): Promise<string> {
    let { tree, files, edits } = item;

    let dir: string = await mkdtemp(join(tmpdir(), 'mprove-merge-'));

    let index: string = join(dir, 'index');

    try {
      await this.run({ args: ['read-tree', tree], index: index });

      let records: string[] = [];

      for (let i = 0; i < files.length; i++) {
        let file: MergeFile = files[i];

        let edit: MergeEdit = edits.find(x => x.path === file.path);

        let state: MergeFileStateOutput = mergeFileState({
          file: file,
          edit: edit
        });

        if (state.isUnresolved) {
          throw new Error('Unresolved merge conflict');
        }

        if (!edit) {
          continue;
        }

        if (!state.version) {
          records.unshift(`0 ${'0'.repeat(tree.length)}\t${file.path}\0`);
          continue;
        }

        let oid: string =
          state.version.oid ||
          (
            await this.run({
              args: ['hash-object', '-w', '--stdin'],
              input: state.version.content
            })
          )
            .toString()
            .trim();

        records.push(`${state.version.mode} ${oid}\t${file.path}\0`);
      }

      await this.run({
        args: ['update-index', '-z', '--index-info'],
        input: records.join(''),
        index: index
      });

      let resolved: string = (
        await this.run({ args: ['write-tree'], index: index })
      )
        .toString()
        .trim();

      return resolved;
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }
}
