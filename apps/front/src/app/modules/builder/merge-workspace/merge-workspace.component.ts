import { CodeEditor } from '@acrodata/code-editor';
import {
  ChangeDetectorRef,
  Component,
  type ElementRef,
  EventEmitter,
  HostListener,
  Input,
  type OnChanges,
  type OnDestroy,
  Output,
  ViewChild
} from '@angular/core';
import { languages } from '@codemirror/language-data';
import { EditorState, type Extension } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { defer, firstValueFrom } from 'rxjs';
import {
  type MergeFileStateOutput,
  mergeFileState
} from '#common/functions/merge-file-state/merge-file-state';
import type { MergeDraft } from '#common/types/backend/parts/merge-draft/merge-draft';
import type { ToBackendGetMergeDraftRequest } from '#common/types/backend/routes/repos/get-merge-draft/get-merge-draft-request';
import type { DiskFileLine } from '#common/types/disk/parts/file/disk-file-line';
import type { MergeFile } from '#common/types/disk/parts/repo/merge-draft-data';
import type {
  MergeChoice,
  MergeEdit
} from '#common/types/disk/parts/repo/merge-edit';
import type { Repo } from '#common/types/disk/parts/repo/repo';
import type { NavState } from '#front/app/queries/nav.query';
import { StructQuery } from '#front/app/queries/struct.query';
import { ApiService } from '#front/app/services/api.service';
import {
  MergeDraftService,
  type PendingMerge
} from '#front/app/services/merge-draft.service';
import { SpinnerService } from '#front/app/services/spinner.service';
import type { ApiResponseForRoute } from '#front/app/types/api-response-for-route';

const actionValues = [
  'save',
  'discard',
  'validate',
  'refresh',
  'commit',
  'close',
  'resume'
] as const;

type WorkspaceAction = (typeof actionValues)[number];

type DraftSource = { branch: string; isRemote: boolean; isPull: boolean };

type DraftNode = { name: string; children?: DraftNode[]; file?: MergeFile };

const tabValues = ['Files', 'Changes', 'My changes'] as const;

type DraftTab = (typeof tabValues)[number];

@Component({
  standalone: false,
  selector: 'm-merge-workspace',
  templateUrl: './merge-workspace.component.html',
  styleUrls: ['./merge-workspace.component.scss'],
  providers: [StructQuery]
})
export class MergeWorkspaceComponent implements OnChanges, OnDestroy {
  @Input() pending: PendingMerge;
  @Output() completed = new EventEmitter<void>();
  @Input() repo: Repo;
  @Input() nav: NavState;
  @ViewChild('modal', { static: true }) modal: ElementRef<HTMLDialogElement>;
  @ViewChild(CodeEditor) editor: CodeEditor;

  readonly tabs = tabValues;
  readonly languages = languages;
  readonly original: Extension[] = [
    EditorState.readOnly.of(true),
    EditorView.editable.of(false)
  ];
  tab: DraftTab = 'Changes';
  draft: MergeDraft;
  selected: MergeFile;
  source: DraftSource;
  nodes: DraftNode[] = [];
  readonly treeOptions = { actionMapping: { mouse: {} }, displayField: 'name' };
  key: string;
  isDirty = false;
  isSaving = false;
  isBusy = false;
  isValidating = false;
  isValidationNeeded = false;
  isSuperseded = false;
  error = '';
  timer: ReturnType<typeof setTimeout>;
  version = 0;
  private lastPending: PendingMerge;
  private generation = 0;

  constructor(
    private api: ApiService,
    private spinnerService: SpinnerService,
    private mergeDraftService: MergeDraftService,
    private preview: StructQuery,
    private cd: ChangeDetectorRef
  ) {}

  ngOnChanges() {
    if (
      !this.nav?.branchId ||
      this.repo?.currentBranchId !== this.nav.branchId ||
      this.repo.repoId !== this.nav.repoId ||
      this.repo.projectId !== this.nav.projectId
    ) {
      return;
    }

    let key: string = this.mergeDraftService.key(this.nav);

    let isNew = key !== this.key;

    if (isNew) {
      this.generation++;
      this.version++;
      clearTimeout(this.timer);
      this.modal?.nativeElement.close();
      this.draft = undefined;
      this.isDirty = false;
      this.isBusy = false;
      this.isSaving = false;
      this.isSuperseded = false;
      this.key = key;
    }

    if (this.pending?.key === key && this.pending !== this.lastPending) {
      this.lastPending = this.pending;
      this.open({ draft: this.pending.draft });
    } else if (isNew && sessionStorage.getItem(key)) {
      this.source = JSON.parse(sessionStorage.getItem(key));

      defer(() => this.action({ action: 'resume' }))
        .pipe(this.spinnerService.appTrack())
        .subscribe();
    }
  }

  open(item: { draft: MergeDraft }) {
    let { draft } = item;

    this.error = '';
    this.draft = structuredClone(draft);
    this.source = {
      branch: draft.data.branch,
      isRemote: draft.data.isRemote,
      isPull: draft.data.isPull
    };
    this.tab = 'Changes';
    this.isValidating = false;
    this.isValidationNeeded =
      draft.data.edits.length > 0 && !Array.isArray(draft.data.errors);
    this.isDirty = false;
    this.isSuperseded = false;
    this.version++;
    this.nodes = [];

    sessionStorage.setItem(this.key, JSON.stringify(this.source));

    let levels: DraftNode[][] = [this.nodes];

    this.draft.data.files.forEach(file => {
      let parts: string[] = file.path.split('/');

      let name: string = parts.pop();

      let nodes: DraftNode[] = this.nodes;

      parts.forEach(part => {
        let folder: DraftNode = nodes.find(
          node => node.name === part && !!node.children
        );

        if (!folder) {
          folder = { name: part, children: [] };
          nodes.push(folder);
          levels.push(folder.children);
        }

        nodes = folder.children;
      });

      nodes.push({ name: name, file: file });
    });

    levels.forEach(nodes => {
      nodes.sort(
        (a, b) =>
          Number(!!a.file) - Number(!!b.file) || a.name.localeCompare(b.name)
      );
    });

    this.selected =
      this.unresolved[0] ?? this.changed[0] ?? this.draft.data.files[0];
    this.preview.updatePart({ errors: this.draft.data.errors ?? [] });
    this.modal.nativeElement.showModal();
    this.cd.markForCheck();
  }

  state(item: { file: MergeFile }): MergeFileStateOutput {
    let { file } = item;

    let state: MergeFileStateOutput = mergeFileState({
      file: file,
      edit: this.draft.data.edits.find(x => x.path === file.path)
    });

    return state;
  }

  get unresolved(): MergeFile[] {
    let files: MergeFile[] = this.draft.data.files.filter(
      file => this.state({ file: file }).isUnresolved
    );

    return files;
  }

  get changed(): MergeFile[] {
    let files: MergeFile[] = this.draft.data.files.filter(file => {
      let state: MergeFileStateOutput = this.state({ file: file });

      return (
        file.isConflict ||
        state.version?.oid !== file.target?.oid ||
        state.version?.mode !== file.target?.mode ||
        state.isUnresolved
      );
    });

    return files;
  }

  get mine(): MergeFile[] {
    let files: MergeFile[] = this.draft.data.files.filter(file =>
      this.draft.data.edits.some(edit => edit.path === file.path)
    );

    return files;
  }

  get edit(): MergeEdit {
    let edit: MergeEdit = this.draft.data.edits.find(
      x => x.path === this.selected?.path
    );

    return edit;
  }

  get content(): string {
    let content: string =
      this.edit?.content ??
      this.state({ file: this.selected }).version?.content ??
      '';

    return content;
  }

  get hunk(): RegExpMatchArray {
    let match: RegExpMatchArray = this.content.match(
      /^<{7,}[^\n]*\n([\s\S]*?)^={7,}\r?\n([\s\S]*?)^>{7,}[^\n]*(?:\n|$)/m
    );

    return match;
  }

  resolve(item: { side: 'target' | 'source' | 'both' }) {
    let { side } = item;

    let [block, left, right] = this.hunk;

    let replacement: string =
      side === 'both' ? left + right : side === 'target' ? left : right;

    this.change({
      choice: 'manual',
      content: this.content.replace(block, () => replacement)
    });
  }

  change(item: { choice?: MergeChoice; content?: string; isReview?: boolean }) {
    let { choice, content, isReview } = item;

    if (
      this.isBusy ||
      this.isSuperseded ||
      (choice !== 'manual' && choice === this.edit?.choice) ||
      (choice === 'manual' && content === this.content && !isReview)
    ) {
      return;
    }

    let path: string = this.selected.path;

    this.draft.data.edits = this.draft.data.edits.filter(x => x.path !== path);

    if (
      choice &&
      !(
        choice === 'manual' &&
        !this.selected.isConflict &&
        content === this.selected.initial?.content
      )
    ) {
      this.draft.data.edits.push({
        path: path,
        choice: choice,
        content: content
      });
    }

    this.dirty({ isFileChange: true });
  }

  reset() {
    if (
      window.confirm(
        'Reset all edits and resolutions to the initial merge preview?'
      )
    ) {
      let isFileChange: boolean = this.draft.data.edits.length > 0;

      this.draft.data.edits = [];
      this.draft.data.message = `Merged branch ${this.draft.data.isRemote ? 'origin/' : ''}${this.draft.data.branch} to ${this.nav.branchId}`;
      this.tab = 'Changes';
      this.selected =
        this.unresolved[0] ?? this.changed[0] ?? this.draft.data.files[0];
      this.dirty({ isFileChange: isFileChange });
    }
  }

  goTo(item: DiskFileLine) {
    let { fileId, fileName, lineNumber } = item;

    let file: MergeFile = this.draft.data.files.find(
      x =>
        `${this.nav.projectId}/${x.path}` === fileId ||
        (!fileId && x.path.split('/').pop() === fileName)
    );

    if (file) {
      this.tab = 'Files';
      this.selected = file;
      this.cd.detectChanges();

      setTimeout(() => {
        let view: EditorView = this.editor?.view;

        if (view && lineNumber > 0 && lineNumber <= view.state.doc.lines) {
          view.dispatch({
            selection: { anchor: view.state.doc.line(lineNumber).from },
            scrollIntoView: true
          });
          view.focus();
        }
      });
    }
  }

  dirty(item: { isFileChange: boolean }) {
    let { isFileChange } = item;

    this.isDirty = true;
    this.version++;
    this.isValidating = false;

    if (isFileChange) {
      this.isValidationNeeded = true;
      this.draft.data.errors = undefined;
      this.preview.updatePart({ errors: [] });
    }

    this.scheduleSave();
  }

  scheduleSave() {
    clearTimeout(this.timer);

    this.timer = setTimeout(() => {
      void this.action({ action: 'save' });
    }, 350);
  }

  get canCommit(): boolean {
    let isReady: boolean =
      !this.isBusy &&
      !this.isSaving &&
      !this.isValidating &&
      !this.isSuperseded &&
      !this.draft.data.isStale &&
      !this.isValidationNeeded &&
      this.unresolved.length === 0;

    return isReady;
  }

  private get identity(): ToBackendGetMergeDraftRequest['input'] {
    let { projectId, repoId, branchId, envId } = this.nav;

    let input: ToBackendGetMergeDraftRequest['input'] = {
      projectId: projectId,
      repoId: repoId,
      branchId: branchId,
      envId: envId,
      theirBranchId: this.source.branch,
      isTheirBranchRemote: this.source.isRemote,
      isPull: this.source.isPull
    };

    return input;
  }

  private failed(item: { code: string }) {
    let { code } = item;

    if (code === 'BACKEND_MERGE_DRAFT_DOES_NOT_EXIST') {
      sessionStorage.removeItem(this.key);
      this.isSuperseded = true;
      this.error = 'This draft no longer exists. Close and reopen the merge.';
    } else if (code === 'BACKEND_MERGE_DRAFT_SUPERSEDED') {
      this.isSuperseded = true;
      this.error =
        'Another window saved this draft. Close and reopen the merge to see its edits.';
    } else {
      this.error = 'Could not complete the request. Retry or reopen the merge.';
    }
  }

  async action(item: { action: WorkspaceAction }) {
    let { action } = item;

    if (this.isSuperseded) {
      if (
        action === 'close' &&
        window.confirm(
          'Close without saving this window’s edits? The newer saved draft will be kept.'
        )
      ) {
        this.close();
      }

      return;
    }

    if (
      this.isBusy ||
      this.isSaving ||
      (action === 'validate' && this.unresolved.length > 0) ||
      (action === 'commit' && !this.canCommit) ||
      (action === 'discard' &&
        !window.confirm('Permanently discard this merge draft?'))
    ) {
      return;
    }

    clearTimeout(this.timer);

    let generation: number = this.generation;

    this.error = '';
    this.isBusy = action !== 'save' && action !== 'validate';

    try {
      while (this.isDirty && action !== 'discard') {
        this.isSaving = true;

        let version: number = this.version;

        let saved: ApiResponseForRoute<'api/ToBackendSaveMergeDraft'> =
          await firstValueFrom(
            this.api.req({
              route: 'api/ToBackendSaveMergeDraft',
              payload: {
                ...this.identity,
                revision: this.draft.revision,
                edits: structuredClone(this.draft.data.edits),
                message: this.draft.data.message
              }
            })
          );

        if (generation !== this.generation) {
          return;
        }

        if (saved.type !== 'Success') {
          this.failed({ code: saved.error.code });

          if (
            action === 'close' &&
            !this.isSuperseded &&
            window.confirm(
              'Save failed. Close without saving the latest edits?'
            )
          ) {
            this.close();
          }

          return;
        }

        this.draft.revision = saved.output.revision;
        this.isDirty = version !== this.version;
        clearTimeout(this.timer);
      }

      if (action === 'save') {
        return;
      }

      if (action === 'close') {
        this.close();

        return;
      }

      if (action === 'resume') {
        let response: ApiResponseForRoute<'api/ToBackendGetMergeDraft'> =
          await firstValueFrom(
            this.api.req({
              route: 'api/ToBackendGetMergeDraft',
              payload: this.identity
            })
          );

        if (generation === this.generation) {
          if (response.type === 'Success') {
            this.open({ draft: response.output.mergeDraft });
          } else {
            this.failed({ code: response.error.code });
          }
        }

        return;
      }

      if (action === 'validate') {
        if (this.unresolved.length === 0) {
          void this.validate({ version: this.version });
        }

        return;
      }

      let payload = { ...this.identity, revision: this.draft.revision };

      if (action === 'discard') {
        let response: ApiResponseForRoute<'api/ToBackendDiscardMergeDraft'> =
          await firstValueFrom(
            this.api.req({
              route: 'api/ToBackendDiscardMergeDraft',
              payload: payload
            })
          );

        if (generation === this.generation) {
          if (response.type === 'Success') {
            this.close();
          } else {
            this.failed({ code: response.error.code });
          }
        }

        return;
      }

      if (action === 'refresh') {
        let response: ApiResponseForRoute<'api/ToBackendRefreshMergeDraft'> =
          await firstValueFrom(
            this.api.req({
              route: 'api/ToBackendRefreshMergeDraft',
              payload: payload
            })
          );

        if (generation !== this.generation) {
          return;
        }

        if (response.type !== 'Success') {
          this.failed({ code: response.error.code });
        } else if (response.output.isIntegrated === true) {
          this.close();
          window.alert('These changes have already been merged.');
        } else {
          this.open({ draft: response.output.mergeDraft });
        }

        return;
      }

      let response: ApiResponseForRoute<'api/ToBackendCommitMergeDraft'> =
        await firstValueFrom(
          this.api.req({
            route: 'api/ToBackendCommitMergeDraft',
            payload: payload
          })
        );

      if (generation !== this.generation) {
        return;
      }

      if (response.type !== 'Success') {
        this.failed({ code: response.error.code });
      } else if (response.output.isPreview === true) {
        this.open({ draft: response.output.mergeDraft });
      } else {
        this.close();
        this.mergeDraftService.apply({
          key: this.key,
          output: response.output
        });
        this.completed.emit();
      }
    } catch {
      if (generation === this.generation) {
        this.error =
          'Could not complete the request. Retry or reopen the merge.';
      }
    } finally {
      if (generation === this.generation) {
        this.isBusy = false;
        this.isSaving = false;
        this.cd.markForCheck();
      }
    }
  }

  async validate(item: { version: number }) {
    let { version } = item;

    this.isValidating = true;

    try {
      let response: ApiResponseForRoute<'api/ToBackendValidateMergeDraft'> =
        await firstValueFrom(
          this.api.req({
            route: 'api/ToBackendValidateMergeDraft',
            payload: {
              ...this.identity,
              revision: this.draft.revision
            }
          })
        );

      if (version !== this.version || !this.draft) {
        return;
      }

      if (response.type !== 'Success') {
        this.failed({ code: response.error.code });
      } else if (response.output.revision === this.draft.revision) {
        this.isValidationNeeded = false;
        this.draft.data.errors = response.output.errors;
        this.preview.updatePart({ errors: this.draft.data.errors });
      }
    } catch {
      if (version === this.version) {
        this.error = 'Validation failed. Try again.';
      }
    } finally {
      if (version === this.version) {
        this.isValidating = false;
        this.cd.markForCheck();
      }
    }
  }

  close() {
    clearTimeout(this.timer);
    sessionStorage.removeItem(this.key);
    this.modal.nativeElement.close();
    this.draft = undefined;
    this.isDirty = false;
    this.version++;

    if (this.mergeDraftService.pending.value?.key === this.key) {
      this.mergeDraftService.pending.next(undefined);
    }
  }

  @HostListener('window:beforeunload', ['$event'])
  beforeUnload(event: BeforeUnloadEvent) {
    if (this.isDirty) {
      event.preventDefault();
    }
  }

  ngOnDestroy() {
    this.generation++;
    this.version++;

    if (this.mergeDraftService.pending.value?.key === this.key) {
      this.mergeDraftService.pending.next(undefined);
    }

    clearTimeout(this.timer);
  }
}
