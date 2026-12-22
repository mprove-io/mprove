import { type ChildProcess, execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  type MergeFileStateOutput,
  mergeFileState
} from '#common/functions/merge-file-state/merge-file-state';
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
  }): Promise<Buffer> {
    let { args, input, index, allowConflict } = item;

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
        (error, stdout) => {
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

  async snapshot(item: {
    target: string;
    source: string;
    tree: string;
    conflicts: string[];
  }): Promise<MergeFile[]> {
    let { target, source, tree, conflicts } = item;

    let files: Map<string, MergeFile> = new Map(
      conflicts.map(path => [path, { path: path, isConflict: true }])
    );

    let versions: Map<string, MergeVersion[]> = new Map();

    let sides: ('target' | 'source' | 'initial')[] = [
      'target',
      'source',
      'initial'
    ];

    let refs = { target: target, source: source, initial: tree };

    let lists: Buffer[] = await Promise.all(
      sides.map(side => this.run({ args: ['ls-tree', '-rz', refs[side]] }))
    );

    lists.forEach((list, i) => {
      list
        .toString()
        .split('\0')
        .filter(Boolean)
        .forEach(entry => {
          let tab: number = entry.indexOf('\t');

          let path: string = entry.slice(tab + 1);

          let [mode, kind, oid] = entry.slice(0, tab).split(' ');

          let file: MergeFile = files.get(path) ?? {
            path: path,
            isConflict: false
          };

          let version: MergeVersion = { mode: mode, oid: oid };

          file[sides[i]] = version;
          files.set(path, file);

          if (kind === 'blob' && mode.startsWith('100')) {
            let matches: MergeVersion[] = versions.get(oid) ?? [];

            matches.push(version);
            versions.set(oid, matches);
          }
        });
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
