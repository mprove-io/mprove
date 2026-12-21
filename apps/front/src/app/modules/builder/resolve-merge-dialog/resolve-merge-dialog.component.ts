import { CodeEditor } from '@acrodata/code-editor';
import type { TreeComponent, TreeNode } from '@ali-hm/angular-tree-component';
import {
  CDK_CONNECTED_OVERLAY_DEFAULT_CONFIG,
  type CdkConnectedOverlayConfig
} from '@angular/cdk/overlay';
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
import { indentWithTab } from '@codemirror/commands';
import { languages } from '@codemirror/language-data';
import { highlightSelectionMatches, searchKeymap } from '@codemirror/search';
import { EditorState, type Extension } from '@codemirror/state';
import { EditorView, keymap, ViewPlugin } from '@codemirror/view';
import uFuzzy from '@leeoniya/ufuzzy';
import { firstValueFrom } from 'rxjs';
import {
  VS_LIGHT_THEME_EXTRA_DIFF,
  VS_LIGHT_THEME_EXTRA_SINGLE
} from '#common/constants/code-themes/themes';
import {
  type MergeFileStateOutput,
  mergeFileState
} from '#common/functions/merge-file-state/merge-file-state';
import type { MergeDraft } from '#common/types/backend/parts/merge-draft/merge-draft';
import type { ToBackendGetMergeDraftRequest } from '#common/types/backend/routes/repos/get-merge-draft/get-merge-draft-request';
import type { DiskFileLine } from '#common/types/disk/parts/file/disk-file-line';
import type { FileStatus } from '#common/types/disk/parts/file/file-status';
import type { MergeFile } from '#common/types/disk/parts/repo/merge-draft-data';
import type {
  MergeChoice,
  MergeEdit
} from '#common/types/disk/parts/repo/merge-edit';
import type { Repo } from '#common/types/disk/parts/repo/repo';
import type { NavState } from '#front/app/queries/nav.query';
import { StructQuery } from '#front/app/queries/struct.query';
import { UserQuery } from '#front/app/queries/user.query';
import { ApiService } from '#front/app/services/api.service';
import {
  MergeDraftService,
  type PendingMerge
} from '#front/app/services/merge-draft.service';
import type { ApiResponseForRoute } from '#front/app/types/api-response-for-route';
import {
  type FileView,
  RecentFilesService
} from '../editor-file-picker/recent-files.service';
import { type Conflict, mergeConflictField } from './merge-conflicts';

const actionValues = [
  'save',
  'discard',
  'validate',
  'refresh',
  'commit',
  'close'
] as const;

type ResolveMergeAction = (typeof actionValues)[number];

type DraftNode = { name: string; children?: DraftNode[]; file?: MergeFile };

type DraftFileState = MergeFileStateOutput & { isEdited: boolean };

const draftStatusValues = ['Unresolved', 'Resolved', 'Edited'] as const;

type DraftFileStatus = FileStatus | (typeof draftStatusValues)[number];

const tabValues = ['Files', 'Changes'] as const;

type DraftTab = (typeof tabValues)[number];

const comparisonBases = ['target', 'source', 'initial'] as const;

type ComparisonBase = (typeof comparisonBases)[number];

@Component({
  standalone: false,
  selector: 'm-resolve-merge-dialog',
  templateUrl: './resolve-merge-dialog.component.html',
  styleUrls: ['./resolve-merge-dialog.component.scss'],
  providers: [
    StructQuery,
    {
      provide: CDK_CONNECTED_OVERLAY_DEFAULT_CONFIG,
      useValue: { usePopover: 'inline' } satisfies CdkConnectedOverlayConfig
    }
  ]
})
export class ResolveMergeDialogComponent implements OnChanges, OnDestroy {
  @Input() pending: PendingMerge;
  @Output() completed = new EventEmitter<void>();
  @Input() repo: Repo;
  @Input() nav: NavState;
  @ViewChild('modal', { static: true }) modal: ElementRef<HTMLDialogElement>;
  @ViewChild(CodeEditor) editor: CodeEditor;

  readonly tabs = tabValues;
  comparisonBase: ComparisonBase = 'target';
  comparisonOptions: { value: ComparisonBase; label: string }[];
  readonly languages = languages;
  readonly theme: Extension = VS_LIGHT_THEME_EXTRA_SINGLE;
  readonly searchExtensions: Extension[] = [
    highlightSelectionMatches(),
    keymap.of(searchKeymap)
  ];
  private resultView?: EditorView;
  private isConflictUpdatePending = false;
  conflictCount = 0;
  conflictIndex = -1;
  readonly resultExtensions: Extension[] = [
    ...this.searchExtensions,
    mergeConflictField,
    EditorState.changeFilter.of(
      tr =>
        !tr.isUserEvent('input.merge') || (!this.isBusy && !this.isSuperseded)
    ),
    ViewPlugin.define(view => {
      this.resultView = view;
      this.scheduleConflictUpdate();

      return {
        update: update => {
          if (update.selectionSet || update.docChanged) {
            this.scheduleConflictUpdate();
          }
        },
        destroy: () => {
          if (this.resultView === view) {
            this.resultView = undefined;
            this.scheduleConflictUpdate();
          }
        }
      };
    })
  ];
  readonly original: Extension[] = [
    ...this.searchExtensions,
    VS_LIGHT_THEME_EXTRA_DIFF,
    EditorState.readOnly.of(true),
    EditorView.editable.of(false)
  ];
  readonly modified: Extension[] = [
    ...this.resultExtensions,
    VS_LIGHT_THEME_EXTRA_DIFF,
    // DiffEditor echoes typed text as a full replacement, resetting the cursor.
    EditorState.changeFilter.of(
      tr => !tr.docChanged || !!tr.selection || !tr.newDoc.eq(tr.startState.doc)
    ),
    keymap.of([indentWithTab])
  ];
  tab: DraftTab = 'Changes';
  draft: MergeDraft;
  selected: MergeFile;
  nodes: DraftNode[] = [];
  word = '';
  filteredFiles: MergeFile[] = [];
  readonly treeOptions = { actionMapping: { mouse: {} }, displayField: 'name' };
  key: string;
  isDirty = false;
  isSaving = false;
  isWaitingForSave = false;
  isSaveFailed = false;
  isBusy = false;
  isCommitting = false;
  isRefreshing = false;
  isValidating = false;
  isValidationNeeded = false;
  isSuperseded = false;
  error = '';
  timer: ReturnType<typeof setTimeout>;
  version = 0;
  private lastPending: PendingMerge;
  private generation = 0;

  constructor(
    private recentFiles: RecentFilesService,
    private api: ApiService,
    private userQuery: UserQuery,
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
      this.isCommitting = false;
      this.isRefreshing = false;
      this.isSaving = false;
      this.isWaitingForSave = false;
      this.isSaveFailed = false;
      this.isSuperseded = false;
      this.key = key;
    }

    if (this.pending?.key === key && this.pending !== this.lastPending) {
      this.lastPending = this.pending;
      this.open({ draft: this.pending.draft });
    }
  }

  open(item: { draft: MergeDraft }) {
    let { draft } = item;

    this.error = '';
    this.isSaveFailed = false;
    this.draft = structuredClone(draft);
    this.comparisonOptions = comparisonBases.map(base => ({
      value: base,
      label:
        base === 'target'
          ? `${this.targetRepoLabel} / ${this.nav.branchId}`
          : base === 'source'
            ? `${this.sourceRepoLabel} / ${draft.data.branch}`
            : 'Initial merge preview'
    }));
    this.selected = undefined;
    this.selectTab({ tab: 'Changes' });
    this.isValidating = false;
    this.isValidationNeeded =
      draft.data.edits.length > 0 && !Array.isArray(draft.data.errors);
    this.isDirty = false;
    this.isSuperseded = false;
    this.version++;
    this.nodes = [];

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

    this.preview.updatePart({ errors: this.draft.data.errors ?? [] });
    this.modal.nativeElement.showModal();
    this.cd.markForCheck();
  }

  private blockUnsavedAction(): boolean {
    let isBlocked = this.isSaving || this.isDirty;

    if (this.isSaving) {
      this.isWaitingForSave = true;
    } else if (this.isDirty) {
      void this.action({ action: 'save', isManualSave: true });
    }

    return isBlocked;
  }

  get fileView(): FileView {
    let view: FileView =
      this.tab === 'Changes' ? 'ResolveChanges' : 'ResolveFiles';

    return view;
  }

  switchFile(item: { file?: MergeFile }): void {
    let { file } = item;

    if (file === this.selected || this.isBusy || this.blockUnsavedAction()) {
      return;
    }

    this.selectFile({ file: file });
  }

  private selectFile(item: { file?: MergeFile }): void {
    let { file } = item;

    this.selected = file;

    this.recentFiles.select({
      view: this.fileView,
      fileId: file?.path,
      path: file?.path
    });
  }

  switchTab(item: { tab: DraftTab }): void {
    let { tab } = item;

    if (this.isBusy || this.blockUnsavedAction()) {
      return;
    }

    this.selectTab({ tab: tab });
  }

  selectTab(item: { tab: DraftTab }) {
    let { tab } = item;

    this.tab = tab;
    this.searchFiles({ word: '' });
    this.comparisonBase = 'target';

    let path: string = this.recentFiles.state({ view: this.fileView })?.fileId;

    this.selected = this.tabFiles.find(file => file.path === path);
  }

  searchFiles(item: { word: string }): void {
    let { word } = item;

    this.word = word;

    if (!word) {
      this.filteredFiles = [];

      return;
    }

    let files: MergeFile[] = this.draft.data.files;

    let paths: string[] = files.map(file => file.path);

    let indices: number[] = new uFuzzy().filter(paths, word) ?? [];

    this.filteredFiles = indices
      .map(index => files[index])
      .sort((a, b) => (a.path > b.path ? 1 : b.path > a.path ? -1 : 0));
  }

  revealSelectedFile(item: { tree: TreeComponent }): void {
    let { tree } = item;

    if (!this.selected) {
      return;
    }

    let node: TreeNode = tree.treeModel.getNodeBy(
      (candidate: TreeNode) => candidate.data.file === this.selected
    );

    node?.ensureVisible();

    this.cd.detectChanges();

    this.modal.nativeElement
      .querySelector('.file-row[aria-pressed="true"]')
      ?.scrollIntoView({ block: 'nearest' });
  }

  get tabFiles(): MergeFile[] {
    let files: MergeFile[] =
      this.tab === 'Files' ? this.draft.data.files : this.changed;

    return files;
  }

  state(item: { file: MergeFile }): DraftFileState {
    let { file } = item;

    let edit: MergeEdit = this.draft.data.edits.find(x => x.path === file.path);

    let state: DraftFileState = {
      ...mergeFileState({ file: file, edit: edit }),
      isEdited: !!edit
    };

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
      let state: DraftFileState = this.state({ file: file });

      return (
        file.isConflict ||
        state.isEdited ||
        state.version?.oid !== file.target?.oid ||
        state.version?.mode !== file.target?.mode ||
        state.isUnresolved
      );
    });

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

  private scheduleConflictUpdate() {
    if (this.isConflictUpdatePending) {
      return;
    }

    // Angular checks the toolbar before replacing the editor in the same pass.
    this.isConflictUpdatePending = true;

    queueMicrotask(() => {
      this.isConflictUpdatePending = false;

      let state: EditorState = this.resultView?.state;

      let conflicts: Conflict[] =
        state?.field(mergeConflictField).conflicts ?? [];

      this.conflictCount = conflicts.length;
      this.conflictIndex = conflicts.findIndex(
        conflict =>
          conflict.from <= state.selection.main.head &&
          state.selection.main.head < conflict.to
      );

      this.cd.markForCheck();
    });
  }

  navigateConflict(item: { isNext: boolean }) {
    let { isNext } = item;

    let view: EditorView = this.resultView;

    let { conflicts } = view.state.field(mergeConflictField);

    let head: number = view.state.selection.main.head;

    let index: number = conflicts.findIndex(conflict =>
      isNext ? conflict.from > head : conflict.to > head
    );

    let anchor: number = isNext
      ? conflicts[Math.max(index, 0)].from
      : conflicts[index <= 0 ? conflicts.length - 1 : index - 1].from;

    view.dispatch({
      selection: { anchor: anchor },
      effects: EditorView.scrollIntoView(anchor, { y: 'center' })
    });
    view.focus();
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

  fileStatus(item: {
    file: MergeFile;
    state: DraftFileState;
  }): DraftFileStatus {
    let { file, state } = item;

    let status: DraftFileStatus;

    if (state.isUnresolved) {
      status = 'Unresolved';
    } else if (state.isEdited) {
      status = file.isConflict ? 'Resolved' : 'Edited';
    } else {
      status = !state.version ? 'Deleted' : !file.target ? 'New' : 'Modified';
    }

    return status;
  }

  get targetRepoLabel(): string {
    let label: string =
      this.nav.repoType === 'dev'
        ? `dev-${this.userQuery.getValue().alias}`
        : this.nav.repoType;

    return label;
  }

  get sourceRepoLabel(): string {
    let label: string = this.draft.data.isRemote
      ? 'production'
      : this.targetRepoLabel;

    return label;
  }

  async copyCommit(item: { commit: string }): Promise<void> {
    let { commit } = item;

    try {
      await navigator.clipboard.writeText(commit);
    } catch {
      window.prompt('Copy commit ID', commit);
    }
  }

  openCommit(item: {
    dialog: HTMLDialogElement;
    message: HTMLInputElement;
  }): void {
    let { dialog, message } = item;

    if (this.isBusy || this.blockUnsavedAction() || !this.canCommit) {
      return;
    }

    message.value = this.draft.data.message;

    dialog.showModal();
  }

  commit(item: { message: string }) {
    let { message } = item;

    if (this.isBusy || this.blockUnsavedAction() || !this.canCommit) {
      return;
    }

    if (message !== this.draft.data.message) {
      this.draft.data.message = message;
      this.dirty({ isFileChange: false });
    }

    void this.action({ action: 'commit' });
  }

  reset() {
    if (this.isBusy || this.blockUnsavedAction()) {
      return;
    }

    if (
      window.confirm(
        'Reset all edits and resolutions to the initial merge preview?'
      )
    ) {
      let isFileChange: boolean = this.draft.data.edits.length > 0;

      this.draft.data.edits = [];
      this.draft.data.message = `Merged branch ${this.draft.data.isRemote ? 'origin/' : ''}${this.draft.data.branch} to ${this.nav.branchId}`;
      this.selectTab({ tab: 'Changes' });

      this.dirty({ isFileChange: isFileChange });
    }
  }

  goTo(item: DiskFileLine) {
    let { fileId, fileName, lineNumber } = item;

    if (this.isBusy || this.blockUnsavedAction()) {
      return;
    }

    let file: MergeFile = this.draft.data.files.find(
      x =>
        `${this.nav.projectId}/${x.path}` === fileId ||
        (!fileId && x.path.split('/').pop() === fileName)
    );

    if (file) {
      this.tab = 'Files';
      this.searchFiles({ word: '' });
      this.selectFile({ file: file });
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

    // The active save loop already picks up newer edits.
    if (this.isSaving) {
      return;
    }

    this.timer = setTimeout(() => {
      void this.action({ action: 'save' });
    }, 350);
  }

  get canCommit(): boolean {
    let isAllowed = !this.isValidating && this.isCommitReady;

    return isAllowed;
  }

  get isCommitReady(): boolean {
    let isReady: boolean =
      !this.isBusy &&
      !this.isSaving &&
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
      theirBranchId: this.draft.data.branch,
      isTheirBranchRemote: this.draft.data.isRemote,
      isPull: this.draft.data.isPull
    };

    return input;
  }

  private failed(item: { code: string }) {
    let { code } = item;

    if (code === 'BACKEND_MERGE_DRAFT_DOES_NOT_EXIST') {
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

  async action(item: { action: ResolveMergeAction; isManualSave?: boolean }) {
    let { action, isManualSave } = item;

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
      (action !== 'save' && action !== 'commit' && this.blockUnsavedAction()) ||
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
    this.isCommitting = action === 'commit';
    this.isRefreshing = action === 'refresh';

    try {
      while (this.isDirty && action !== 'discard') {
        this.isSaving = true;
        this.isWaitingForSave ||= action !== 'save' || isManualSave === true;
        this.isSaveFailed = false;

        this.cd.markForCheck();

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
        if (this.isSaving && this.isDirty && !this.isSuperseded) {
          this.isSaveFailed = true;
          this.error = '';
          clearTimeout(this.timer);
        }

        this.isBusy = false;
        this.isCommitting = false;
        this.isRefreshing = false;
        this.isSaving = false;
        this.isWaitingForSave = false;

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
