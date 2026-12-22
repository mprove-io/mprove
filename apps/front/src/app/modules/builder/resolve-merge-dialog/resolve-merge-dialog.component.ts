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
import type { MergeDraftApi } from '#common/types/backend/parts/merge-draft/merge-draft';
import type { MergeDraftFileApi } from '#common/types/backend/parts/merge-draft/merge-draft-file-api';
import type { ToBackendGetMergeDraftRequest } from '#common/types/backend/routes/repos/get-merge-draft/get-merge-draft-request';
import type { DiskFileLine } from '#common/types/disk/parts/file/disk-file-line';
import type { FileStatus } from '#common/types/disk/parts/file/file-status';
import type { MergeDraftCloseReason } from '#common/types/disk/parts/repo/merge-draft-close-reason';
import type {
  MergeChoice,
  MergeEdit
} from '#common/types/disk/parts/repo/merge-edit';
import type { MergeFile } from '#common/types/disk/parts/repo/merge-file';
import type { Repo } from '#common/types/disk/parts/repo/repo';
import type { NavState } from '#front/app/queries/nav.query';
import { StructQuery } from '#front/app/queries/struct.query';
import { UserQuery } from '#front/app/queries/user.query';
import { ApiService } from '#front/app/services/api.service';
import {
  MergeDraftService,
  type PendingMerge
} from '#front/app/services/merge-draft.service';
import { MyDialogService } from '#front/app/services/my-dialog.service';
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

type DraftNode = {
  name: string;
  children?: DraftNode[];
  file?: MergeDraftFileApi;
};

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
  @ViewChild('commitDialog') commitDialog: ElementRef<HTMLDialogElement>;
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
      tr => !tr.isUserEvent('input.merge') || !this.isBusy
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
  draft: MergeDraftApi;
  selected: MergeFile;
  selectedInfo: MergeDraftFileApi;
  edit: MergeEdit;
  isLoadingFile = false;
  private fileRequest = 0;
  private isFileDirty = false;
  private isResetting = false;
  nodes: DraftNode[] = [];
  word = '';
  filteredFiles: MergeDraftFileApi[] = [];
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
    private myDialogService: MyDialogService,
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
      this.clearSelection();
      this.isDirty = false;
      this.isBusy = false;
      this.isCommitting = false;
      this.isRefreshing = false;
      this.isSaving = false;
      this.isWaitingForSave = false;
      this.isSaveFailed = false;
      this.key = key;
    }

    if (this.pending?.key === key && this.pending !== this.lastPending) {
      this.lastPending = this.pending;
      this.open({ draft: this.pending.draft });
    }
  }

  open(item: { draft: MergeDraftApi }) {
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
            ? `${this.sourceRepoLabel} / ${draft.sourceBranchId}`
            : 'Initial merge preview'
    }));
    this.isFileDirty = false;
    this.isResetting = false;
    this.selectTab({ tab: 'Changes' });
    this.isValidating = false;
    this.isValidationNeeded =
      draft.files.some(file => !!file.choice) && !Array.isArray(draft.errors);
    this.isDirty = false;
    this.version++;
    this.nodes = [];

    let levels: DraftNode[][] = [this.nodes];

    this.draft.files.forEach(file => {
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

    this.preview.updatePart({ errors: this.draft.errors ?? [] });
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

  switchFile(item: { file?: MergeDraftFileApi }): void {
    let { file } = item;

    if (
      file === this.selectedInfo ||
      this.isBusy ||
      this.blockUnsavedAction()
    ) {
      return;
    }

    void this.selectFile({ file: file });
  }

  private clearSelection(): void {
    this.fileRequest++;
    this.isLoadingFile = false;
    this.selected = undefined;
    this.selectedInfo = undefined;
    this.edit = undefined;
  }

  private async selectFile(item: { file?: MergeDraftFileApi }): Promise<void> {
    let { file } = item;

    this.clearSelection();

    this.recentFiles.select({
      view: this.fileView,
      fileId: file?.path,
      path: file?.path
    });

    if (!file) {
      return;
    }

    let request: number = this.fileRequest;

    this.selectedInfo = file;
    this.isLoadingFile = true;
    this.error = '';

    try {
      let response: ApiResponseForRoute<'api/ToBackendGetMergeDraftFile'> =
        await firstValueFrom(
          this.api.req({
            route: 'api/ToBackendGetMergeDraftFile',
            payload: {
              ...this.identity,
              path: file.path,
              revision: this.draft.revision
            }
          })
        );

      if (request !== this.fileRequest) {
        return;
      }

      if (response.type === 'Success') {
        this.selected = response.output.file;
        this.edit = response.output.edit;
      } else {
        this.selectedInfo = undefined;
        this.failed(response.error);
      }
    } catch {
      if (request === this.fileRequest) {
        this.selectedInfo = undefined;
        this.error = 'Could not load the file. Select it again to retry.';
      }
    } finally {
      if (request === this.fileRequest) {
        this.isLoadingFile = false;
        this.cd.markForCheck();
      }
    }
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

    let files: MergeDraftFileApi[] = this.tabFiles;

    let file: MergeDraftFileApi =
      files.find(x => x.path === path) ??
      files.find(x => x.isUnresolved) ??
      files[0];

    void this.selectFile({ file: file });
  }

  searchFiles(item: { word: string }): void {
    let { word } = item;

    this.word = word;

    if (!word) {
      this.filteredFiles = [];

      return;
    }

    let files: MergeDraftFileApi[] = this.draft.files;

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
      (candidate: TreeNode) => candidate.data.file === this.selectedInfo
    );

    node?.ensureVisible();

    this.cd.detectChanges();

    this.modal.nativeElement
      .querySelector('.file-row[aria-pressed="true"]')
      ?.scrollIntoView({ block: 'nearest' });
  }

  get tabFiles(): MergeDraftFileApi[] {
    let files: MergeDraftFileApi[] =
      this.tab === 'Files' ? this.draft.files : this.changed;

    return files;
  }

  get selectedState(): MergeFileStateOutput {
    let state: MergeFileStateOutput = mergeFileState({
      file: this.selected,
      edit: this.edit
    });

    return state;
  }

  get unresolved(): MergeDraftFileApi[] {
    let files: MergeDraftFileApi[] = this.draft.files.filter(
      file => file.isUnresolved
    );

    return files;
  }

  get changed(): MergeDraftFileApi[] {
    let files: MergeDraftFileApi[] = this.draft.files.filter(
      file => file.isChanged
    );

    return files;
  }

  get content(): string {
    let content: string =
      this.edit?.content ?? this.selectedState.version?.content ?? '';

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
      !this.selected ||
      (choice !== 'manual' && choice === this.edit?.choice) ||
      (choice === 'manual' && content === this.content && !isReview)
    ) {
      return;
    }

    let path: string = this.selected.path;

    this.edit = undefined;

    if (
      choice &&
      !(
        choice === 'manual' &&
        !this.selected.isConflict &&
        content === this.selected.initial?.content
      )
    ) {
      this.edit = {
        path: path,
        choice: choice,
        content: content
      };
    }

    this.isFileDirty = true;
    this.selectedInfo.choice = this.edit?.choice;
    this.selectedInfo.isUnresolved = this.selectedState.isUnresolved;
    this.selectedInfo.isChanged =
      this.selectedInfo.isInitialChange || !!this.edit;

    this.dirty({ isFileChange: true });
  }

  fileStatus(item: { file: MergeDraftFileApi }): DraftFileStatus {
    let { file } = item;

    let status: DraftFileStatus;

    if (file.isUnresolved) {
      status = 'Unresolved';
    } else if (file.choice) {
      status = file.isConflict ? 'Resolved' : 'Edited';
    } else {
      status = !file.hasInitial
        ? 'Deleted'
        : !file.hasTarget
          ? 'New'
          : 'Modified';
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
    let label: string = this.draft.isSourceRemote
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

    message.value = this.draft.message;

    dialog.showModal();
  }

  commit(item: { message: string }) {
    let { message } = item;

    if (this.isBusy || this.blockUnsavedAction() || !this.canCommit) {
      return;
    }

    if (message !== this.draft.message) {
      this.draft.message = message;
      this.dirty({ isFileChange: false });
    }

    void this.action({ action: 'commit' });
  }

  get hasUserEdits(): boolean {
    let isEdited: boolean = this.draft.files.some(file => !!file.choice);

    return isEdited;
  }

  reset() {
    if (this.isBusy || !this.hasUserEdits || this.blockUnsavedAction()) {
      return;
    }

    if (
      window.confirm(
        'Reset all edits and resolutions to the initial merge preview?'
      )
    ) {
      this.clearSelection();
      this.isResetting = true;
      this.draft.files.forEach(file => {
        file.choice = undefined;
        file.isChanged = file.isInitialChange;
        file.isUnresolved = file.isConflict;
      });
      this.draft.message = `Merged branch ${this.draft.isSourceRemote ? 'origin/' : ''}${this.draft.sourceBranchId} to ${this.nav.branchId}`;

      this.dirty({ isFileChange: true });
    }
  }

  async goTo(item: DiskFileLine) {
    let { fileId, fileName, lineNumber } = item;

    if (this.isBusy || this.blockUnsavedAction()) {
      return;
    }

    let file: MergeDraftFileApi = this.draft.files.find(
      x =>
        `${this.nav.projectId}/${x.path}` === fileId ||
        (!fileId && x.path.split('/').pop() === fileName)
    );

    if (file) {
      this.tab = 'Files';
      this.searchFiles({ word: '' });
      await this.selectFile({ file: file });

      if (file !== this.selectedInfo || !this.selected) {
        return;
      }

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
      this.draft.errors = undefined;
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
      !this.draft.isStale &&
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
      theirBranchId: this.draft.sourceBranchId,
      isTheirBranchRemote: this.draft.isSourceRemote,
      isPull: this.draft.isPull
    };

    return input;
  }

  private failed(item: { code: string; reason?: MergeDraftCloseReason }) {
    let { code, reason } = item;

    if (
      code === 'BACKEND_MERGE_DRAFT_DOES_NOT_EXIST' ||
      code === 'BACKEND_MERGE_DRAFT_SUPERSEDED'
    ) {
      this.close();

      this.myDialogService.showMergeStatus({
        reason:
          code === 'BACKEND_MERGE_DRAFT_SUPERSEDED'
            ? 'superseded'
            : (reason ?? 'unavailable')
      });
    } else {
      this.error = 'Could not complete the request. Retry or reopen the merge.';
    }
  }

  async action(item: { action: ResolveMergeAction; isManualSave?: boolean }) {
    let { action, isManualSave } = item;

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
                edit: this.isFileDirty ? this.edit : undefined,
                clearPath:
                  this.isFileDirty && !this.edit
                    ? this.selected.path
                    : undefined,
                resetAll: this.isResetting,
                message: this.draft.message
              }
            })
          );

        if (generation !== this.generation) {
          return;
        }

        if (saved.type !== 'Success') {
          this.failed(saved.error);

          return;
        }

        this.draft.revision = saved.output.revision;
        this.isDirty = version !== this.version;
        if (!this.isDirty) {
          this.isFileDirty = false;
          if (this.isResetting) {
            this.isResetting = false;
            this.selectTab({ tab: 'Changes' });
          }
        }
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
            this.failed(response.error);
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
          this.failed(response.error);
        } else if (response.output.isIntegrated === true) {
          this.close();
          this.myDialogService.showMergeStatus({ reason: 'integrated' });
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
        this.failed(response.error);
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
        if (this.isSaving && this.isDirty) {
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
        this.failed(response.error);
      } else if (response.output.revision === this.draft.revision) {
        this.isValidationNeeded = false;
        this.draft.errors = response.output.errors;
        this.preview.updatePart({ errors: this.draft.errors });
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
    this.generation++;
    this.clearSelection();
    clearTimeout(this.timer);
    this.commitDialog?.nativeElement.close();
    this.modal.nativeElement.close();
    this.draft = undefined;
    this.isDirty = false;
    this.isBusy = false;
    this.isSaving = false;
    this.isWaitingForSave = false;
    this.isCommitting = false;
    this.isRefreshing = false;
    this.isValidating = false;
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
    this.clearSelection();
    this.generation++;
    this.version++;

    if (this.mergeDraftService.pending.value?.key === this.key) {
      this.mergeDraftService.pending.next(undefined);
    }

    clearTimeout(this.timer);
  }
}
