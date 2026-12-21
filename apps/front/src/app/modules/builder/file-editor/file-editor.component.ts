import { CodeEditor, DiffEditor } from '@acrodata/code-editor';
import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  Input,
  type OnChanges,
  OnDestroy,
  OnInit,
  ViewChild
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { defaultKeymap, indentWithTab } from '@codemirror/commands';
import { LanguageDescription } from '@codemirror/language';
import { Diagnostic, linter } from '@codemirror/lint';
import { highlightSelectionMatches, searchKeymap } from '@codemirror/search';
import {
  Annotation,
  Compartment,
  EditorSelection,
  EditorState,
  Extension,
  Transaction,
  TransactionSpec
} from '@codemirror/state';
import { EditorView, KeyBinding, keymap } from '@codemirror/view';
import { defer, ReplaySubject, Subscription } from 'rxjs';
import { filter, take, tap } from 'rxjs/operators';
import {
  LIGHT_PLUS_THEME_EXTRA_DIFF,
  LIGHT_PLUS_THEME_EXTRA_DIFF_READ,
  LIGHT_PLUS_THEME_EXTRA_SINGLE,
  LIGHT_PLUS_THEME_EXTRA_SINGLE_READ,
  VS_LIGHT_THEME_EXTRA_DIFF,
  VS_LIGHT_THEME_EXTRA_DIFF_READ,
  VS_LIGHT_THEME_EXTRA_SINGLE,
  VS_LIGHT_THEME_EXTRA_SINGLE_READ
} from '#common/constants/code-themes/themes';
import {
  EMPTY_CHART_ID,
  MPROVE_CONFIG_DIR_DOT_SLASH,
  MPROVE_CONFIG_FILENAME
} from '#common/constants/top';
import {
  BLOCKML_EXT_LIST,
  LIGHT_PLUS_LANGUAGES
} from '#common/constants/top-front';
import { encodeFilePath } from '#common/functions/encode-file-path/encode-file-path';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isDefinedAndNotEmpty } from '#common/functions/is-defined-and-not-empty/is-defined-and-not-empty';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { Member } from '#common/types/backend/parts/member';
import type { ModelX } from '#common/types/backend/parts/model/model-x';
import type { ToBackendGetChartOutput } from '#common/types/backend/routes/charts/get-chart/get-chart-output';
import type { ToBackendGetChartRequest } from '#common/types/backend/routes/charts/get-chart/get-chart-request';
import type { ToBackendGetModelsOutput } from '#common/types/backend/routes/models/get-models/get-models-output';
import type { ToBackendGetModelsRequest } from '#common/types/backend/routes/models/get-models/get-models-request';
import type { FileExtension } from '#common/types/blockml/parts/file/file-extension';
import type { BuilderLeft } from '#common/types/front/builder/builder-left';
import { FileAutosaveService } from '#front/app/modules/builder/file-autosave.service';
import { FileQuery, FileState } from '#front/app/queries/file.query';
import { MemberQuery } from '#front/app/queries/member.query';
import { NavQuery, NavState } from '#front/app/queries/nav.query';
import { StructQuery, StructState } from '#front/app/queries/struct.query';
import { UiQuery } from '#front/app/queries/ui.query';
import { ApiService } from '#front/app/services/api.service';
import { HighLightService } from '#front/app/services/highlight.service';
import { MyDialogService } from '#front/app/services/my-dialog.service';
import { NavigateService } from '#front/app/services/navigate.service';
import type { PlaceName } from '#front/app/services/place-name';
import { SpinnerService } from '#front/app/services/spinner.service';

type HistoryEntry = {
  fullDocContent: string;
  positionToA: number;
  positionToB: number;
};

export const malloyCommentToggle = Annotation.define<'toggle'>();

@Component({
  standalone: false,
  selector: 'm-file-editor',
  templateUrl: './file-editor.component.html'
})
export class FileEditorComponent
  implements OnChanges, OnInit, OnDestroy, AfterViewInit
{
  @Input() secondFile?: FileState;

  private readonly secondFile$ = new ReplaySubject<FileState>(1);

  ngOnChanges(): void {
    if (this.secondFile) {
      this.secondFile$.next(this.secondFile);
    }
  }

  get placeName(): PlaceName {
    let placeName: PlaceName = this.secondFile ? 'Right' : 'Main';

    return placeName;
  }

  isEditorOptionsInitComplete = false;

  @ViewChild('codeEditor', { static: false })
  codeEditorRef: CodeEditor;

  @ViewChild('diffEditor', { static: false })
  diffEditorRef: DiffEditor;

  indentWithTab = true;
  indentUnit = '  ';

  languages: LanguageDescription[] = [];
  originalLanguages: LanguageDescription[] = [];

  lang: string;

  theme: Extension = VS_LIGHT_THEME_EXTRA_SINGLE;

  diagnostics: Diagnostic[] = [];

  customHistoryAnnotation = Annotation.define();
  maxHistoryOperations = 100;

  undoStack: HistoryEntry[] = [];
  redoStack: HistoryEntry[] = [];

  beforeChangeFilter = EditorState.transactionFilter.of(
    (transaction: Transaction): Transaction => {
      let trackedEvents: string[] = [
        'input',
        'input.type',
        'input.type.compose',
        'input.paste',
        'input.drop',
        'input.complete',
        'delete',
        'delete.selection',
        'delete.forward',
        'delete.backward',
        'delete.cut',
        'move',
        'move.drop',
        'select',
        'select.pointer',
        'comment',
        'uncomment'
      ];

      if (
        (transaction.annotation(malloyCommentToggle) ||
          trackedEvents.some(event => transaction.isUserEvent(event))) &&
        transaction.docChanged
      ) {
        // console.log('fileEditor - beforeChangeFilter - updateDocText ');

        if (transaction.annotation(this.customHistoryAnnotation)) {
          return transaction;
        }

        let positionToA: number;
        let positionToB: number;

        if (transaction.changes && !transaction.changes.empty) {
          transaction.changes.iterChanges(
            (fromA: number, toA: number, fromB: number, toB: number) => {
              if (positionToA === undefined) {
                positionToA = toA;
              }
              if (positionToB === undefined) {
                positionToB = toB;
              }
            }
          );
        }

        this.undoStack.push({
          fullDocContent: transaction.startState.doc.toString(),
          positionToA: positionToA,
          positionToB: positionToB
        });

        this.redoStack = [];

        if (this.undoStack.length > this.maxHistoryOperations) {
          this.undoStack.shift();
        }
      }

      return transaction;
    }
  );

  customUndo: (view: EditorView) => boolean = ({
    state,
    dispatch
  }: EditorView) => {
    if (this.undoStack.length === 0) {
      return false;
    }

    let undoOperation: HistoryEntry = this.undoStack.pop();

    let tr: TransactionSpec = {
      changes: {
        from: 0,
        to: state.doc.length,
        insert: undoOperation.fullDocContent
      },
      selection: EditorSelection.cursor(undoOperation.positionToA),
      annotations: [
        Transaction.userEvent.of('undo'),
        this.customHistoryAnnotation.of(true)
      ],
      scrollIntoView: true,
      effects: [
        EditorView.scrollIntoView(undoOperation.positionToA, {
          y: 'center',
          x: 'nearest'
        })
      ]
    };

    this.redoStack.push({
      fullDocContent: state.doc.toString(),
      positionToA: undoOperation.positionToA,
      positionToB: undoOperation.positionToB
    });

    if (this.redoStack.length > this.maxHistoryOperations) {
      this.redoStack.shift();
    }

    dispatch(state.update(tr));

    return true;
  };

  customRedo: (view: EditorView) => boolean = ({
    state,
    dispatch
  }: EditorView) => {
    if (this.redoStack.length === 0) {
      return false;
    }

    let redoOperation: HistoryEntry = this.redoStack.pop();

    let tr: TransactionSpec = {
      changes: {
        from: 0,
        to: state.doc.length,
        insert: redoOperation.fullDocContent
      },
      selection: EditorSelection.cursor(redoOperation.positionToB),
      annotations: [
        Transaction.userEvent.of('redo'),
        this.customHistoryAnnotation.of(true)
      ],
      scrollIntoView: true,
      effects: [
        EditorView.scrollIntoView(redoOperation.positionToB, {
          y: 'center',
          x: 'nearest',
          yMargin: 50,
          xMargin: 20
        })
      ]
    };

    this.undoStack.push({
      fullDocContent: state.doc.toString(),
      positionToA: redoOperation.positionToA,
      positionToB: redoOperation.positionToB
    });

    if (this.undoStack.length > this.maxHistoryOperations) {
      this.undoStack.shift();
    }

    dispatch(state.update(tr));

    return true;
  };

  malloyKeymap: KeyBinding[] = [
    {
      key: 'Cmd-/',
      run(view: EditorView) {
        let isEditable = view.state.facet(EditorView.editable);

        if (view.state.readOnly || isEditable === false) {
          return false;
        }

        let selection = view.state.selection;
        let changes: { from: number; to: number; insert: string }[] = [];

        if (selection.ranges.length === 1 && selection.main.empty) {
          // Single cursor: Handle as before (toggle the one line)
          let { from } = selection.main;
          let line = view.state.doc.lineAt(from);
          let lineText = view.state.doc.sliceString(line.from, line.to);

          let isCommented =
            lineText.startsWith('-- ') || lineText.startsWith('// ');
          let newLineText: string;
          if (isCommented) {
            let prefix = lineText.startsWith('-- ') ? '-- ' : '// ';
            let prefixLength = prefix.length;
            let newContent = lineText.slice(prefixLength);
            newLineText = newContent; // Remove prefix from most left
          } else {
            newLineText = '-- ' + lineText; // Add at most left (column 0)
          }
          changes.push({ from: line.from, to: line.to, insert: newLineText });
        } else {
          // Multi-line selection: Check if ALL lines are commented; if yes, uncomment all; else, comment all (double on already commented)
          let ranges = selection.ranges;
          let minLine = Infinity;
          let maxLine = -Infinity;

          // Find the overall line range
          ranges.forEach(range => {
            let startLine = view.state.doc.lineAt(range.from).number;
            let endLine = view.state.doc.lineAt(range.to).number;
            minLine = Math.min(minLine, startLine);
            maxLine = Math.max(maxLine, endLine);
          });

          // Collect lines and check if all are commented
          let allCommented = true;
          let lineInfos: {
            line: any;
            lineText: string;
            isCommented: boolean;
            prefix?: string;
          }[] = [];

          for (let lineNum = minLine; lineNum <= maxLine; lineNum++) {
            let line = view.state.doc.line(lineNum);
            let lineText = view.state.doc.sliceString(line.from, line.to);

            let isCommented =
              lineText.startsWith('-- ') || lineText.startsWith('// ');
            let prefix = lineText.startsWith('-- ') ? '-- ' : '// ';

            lineInfos.push({
              line,
              lineText,
              isCommented,
              prefix
            });

            if (!isCommented) {
              allCommented = false;
            }
          }

          // Apply changes based on state
          let shouldUncomment = allCommented;
          lineInfos.forEach(info => {
            let newLineText: string;
            if (shouldUncomment) {
              // Uncomment: Remove prefix from most left
              let prefixLength = info.prefix.length;
              let newContent = info.lineText.slice(prefixLength);
              newLineText = newContent;
            } else {
              // Comment: Add "-- " at most left (double if already)
              newLineText = '-- ' + info.lineText;
            }

            // Only add if changed
            if (newLineText !== info.lineText) {
              changes.push({
                from: info.line.from,
                to: info.line.to,
                insert: newLineText
              });
            }
          });
        }

        if (changes.length > 0) {
          view.dispatch({
            changes,
            annotations: malloyCommentToggle.of('toggle')
          });
        }

        return true;
      }
    }
  ];

  customHistoryKeymap: KeyBinding[] = [
    { key: 'Mod-z', run: this.customUndo, preventDefault: true },
    {
      key: 'Mod-y',
      mac: 'Mod-Shift-z',
      run: this.customRedo,
      preventDefault: true
    },
    { linux: 'Ctrl-Shift-z', run: this.customRedo, preventDefault: true }
  ];

  baseExtensions: Extension[] = [
    highlightSelectionMatches(),
    keymap.of([...defaultKeymap, ...searchKeymap, ...this.customHistoryKeymap])
  ];

  mainPrepExtensions: Extension[] = [
    ...this.baseExtensions,
    this.beforeChangeFilter
  ];

  mainExtensions: Extension[] = [];

  diffOriginalExtensions: Extension[] = [
    ...this.baseExtensions,
    EditorState.readOnly.of(true)
  ];

  diffModifiedExtensions: Extension[] = [
    ...this.baseExtensions,
    this.beforeChangeFilter,
    EditorState.readOnly.of(false),
    keymap.of([indentWithTab])
  ];

  originalExtensions: Extension[];
  modifiedExtensions: Extension[];

  line: number;

  showGoTo = false;

  builderLeft: BuilderLeft;
  builderLeft$ = this.uiQuery.builderLeft$.pipe(
    tap(x => {
      let nextView: BuilderLeft = this.secondFile ? 'Tree' : x;

      if (isDefined(this.builderLeft) && this.builderLeft !== nextView) {
        this.autosave.close({ placeName: this.placeName });

        this.file = new FileState();
        this.content = '';
        this.originalContent = '';
        this.diffContent = { original: '', modified: '' };
        this.undoStack = [];
        this.redoStack = [];
        this.diagnostics = [];
        this.showDiff = false;
        this.showGoTo = false;
        this.lang = undefined;
        this.mainExtensions = [...this.mainPrepExtensions];
      }

      this.builderLeft = nextView;
      this.cd.detectChanges();
    })
  );

  nav: NavState;
  nav$ = this.navQuery.select().pipe(
    tap(x => {
      this.nav = x;
      this.cd.detectChanges();
    })
  );

  originalContent: string;
  content: string;

  showDiff = false;

  diffContent: { original: string; modified: string } = {
    original: '',
    modified: ''
  };

  specialText: string;

  isSelectedFileValid = true;

  file: FileState;
  file$ = defer(() =>
    this.secondFile ? this.secondFile$ : this.fileQuery.select()
  ).pipe(
    tap(async (x: FileState) => {
      this.file = x;

      this.undoStack = [];
      this.redoStack = [];

      this.originalContent = x.originalContent;

      if (x.isMissing) {
        this.autosave.close({ placeName: this.placeName });

        this.content = '';
        this.diffContent = { original: '', modified: '' };
        this.showDiff = false;
        this.showGoTo = false;
        this.diagnostics = [];

        return;
      }

      this.content = this.autosave.open({
        placeName: this.placeName,
        fileNodeId: x.fileNodeId,
        content: x.content
      });

      this.diffContent = {
        original: this.originalContent,
        modified: this.content
      };

      await this.setLanguage();

      if (this.file !== x) {
        return;
      }

      this.checkSelectedFile();

      this.cd.detectChanges();

      // console.log('fileEditor - file$ - updateDocText ');

      this.highLightService.updateDocText({
        placeName: this.placeName,
        docText: this.content,
        shikiLanguage: this.lang?.toLowerCase(),
        shikiTheme: 'light-plus-extended',
        isThrottle: false
      });

      if (this.builderLeft !== 'Tree') {
        this.highLightService.updateDocText({
          placeName: 'Original',
          docText: x.originalContent,
          shikiLanguage: this.lang?.toLowerCase(),
          shikiTheme: 'light-plus-extended',
          isThrottle: false
        });
      }
    })
  );

  struct: StructState;
  struct$ = this.structQuery.select().pipe(
    tap(x => {
      this.struct = x;
      this.refreshMarkers();
      this.checkSelectedFile();

      this.cd.detectChanges();
    })
  );

  routeLine$ = this.route.queryParams.pipe(
    tap(params => {
      this.line = Number(params['line'] ? params['line'] : 1);
      this.moveMainEditorToLine();
    })
  );

  fileId$ = this.fileQuery.fileId$.pipe(
    filter(v => !!v),
    tap((fileId: string) => {
      this.moveMainEditorToLine();
    })
  );

  member: Member;
  member$ = this.memberQuery.select().pipe(
    tap(x => {
      this.member = x;
      this.cd.detectChanges();
    })
  );

  isHighlighterReady: boolean;
  isHighlighterReady$ = this.uiQuery.select().pipe(
    tap(x => {
      this.isHighlighterReady = x.isHighlighterReady;

      if (
        this.isHighlighterReady === true &&
        this.isEditorOptionsInitComplete === false
      ) {
        this.initEditorOptions();
      }
    })
  );

  workerTaskCompletedSubscription: Subscription;

  constructor(
    private spinnerService: SpinnerService,
    private fileQuery: FileQuery,
    private structQuery: StructQuery,
    protected uiQuery: UiQuery,
    private navQuery: NavQuery,
    private autosave: FileAutosaveService,
    private memberQuery: MemberQuery,
    private cd: ChangeDetectorRef,
    private apiService: ApiService,
    private highLightService: HighLightService,
    private navigateService: NavigateService,
    private myDialogService: MyDialogService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.workerTaskCompletedSubscription = new Subscription();

    this.workerTaskCompletedSubscription.add(
      this.autosave.edit$.subscribe(edit => {
        if (
          !this.autosave.isOpen({
            placeName: this.placeName,
            fileKey: edit.fileKey
          }) ||
          edit.content === this.content
        ) {
          return;
        }

        this.content = edit.content;
        this.diffContent.modified = edit.content;

        // Full-document undo snapshots predate the other panel's edit.
        this.undoStack = [];
        this.redoStack = [];

        this.autosave.mirror({
          view:
            this.builderLeft === 'Tree'
              ? this.codeEditorRef?.view
              : this.diffEditorRef?.mergeView?.b,
          content: edit.content
        });

        this.highlightContent();
      })
    );

    this.workerTaskCompletedSubscription.add(
      this.highLightService.workerTaskCompleted.subscribe(eventData => {
        if (
          eventData.placeName === 'Original' &&
          !this.secondFile &&
          this.diffEditorRef?.mergeView
        ) {
          this.updateDockAndDispatchOriginal();
        } else if (eventData.placeName === this.placeName) {
          this.updateDockAndDispatch();
        }
      })
    );
  }

  initEditorOptions() {
    let mainLanguagesResult = this.highLightService.getLanguages({
      placeName: this.placeName
    });

    let originalLanguagesResult = this.highLightService.getLanguages({
      placeName: 'Original'
    });

    this.languages = mainLanguagesResult.languages;
    this.originalLanguages = originalLanguagesResult.languages;

    this.mainExtensions = [...this.mainPrepExtensions];

    this.isEditorOptionsInitComplete = true;

    this.setLanguage();

    this.cd.detectChanges();
  }

  ngAfterViewInit() {
    this.moveMainEditorToLine();
  }

  checkSelectedFile() {
    let errorFileIds: string[] = this.structQuery
      .getValue()
      .errors.map(e =>
        e.lines
          .map(l =>
            encodeFilePath({
              filePath: l.fileId.split('/').slice(1).join('/')
            })
          )
          .flat()
      )
      .flat();

    this.isSelectedFileValid = isUndefined(this.file.fileId)
      ? true
      : errorFileIds.indexOf(this.file.fileId) < 0;
  }

  async setLanguage() {
    if (
      isUndefined(this.file?.name) ||
      this.file.isMissing ||
      this.isEditorOptionsInitComplete === false
    ) {
      return;
    }

    let file: FileState = this.file;

    this.showDiff = false;

    this.nav = this.navQuery.getValue();
    this.struct = this.structQuery.getValue();

    let mdir = this.struct.mproveConfig.mproveDirValue;
    if (isDefined(this.struct.mproveConfig.mproveDirValue)) {
      if (mdir.substring(0, 1) === '.') {
        mdir = mdir.substring(1);
      }
      if (mdir.substring(0, 1) === '/') {
        mdir = mdir.substring(1);
      }
    }

    let ar = this.file.name.split('.');
    let ext = ar.pop();
    let dotExt = `.${ext}`;

    let language: any;
    let originalLanguage: any;

    if (BLOCKML_EXT_LIST.map(ex => ex.toString()).indexOf(dotExt) >= 0) {
      this.lang = 'YAML';
      language = this.languages.find((x: any) => x.name === this.lang);
      originalLanguage = this.originalLanguages.find(
        (x: any) => x.name === this.lang
      );
    } else {
      language = this.languages.find(
        (x: any) => x.extensions.indexOf(ext) > -1
      );
      originalLanguage = this.originalLanguages.find(
        (x: any) => x.extensions.indexOf(ext) > -1
      );

      this.lang = language?.name;
    }

    if (
      this.lang === 'malloy' ||
      this.lang === 'malloysql' ||
      this.lang === 'malloynb'
    ) {
      // also in createLinter()
      this.mainExtensions = [
        ...this.mainPrepExtensions,
        keymap.of([...this.malloyKeymap])
      ];
    }

    let nav = this.navQuery.getValue();

    this.theme =
      LIGHT_PLUS_LANGUAGES.indexOf(this.lang?.toLowerCase()) > -1
        ? nav.repoType === 'production'
          ? LIGHT_PLUS_THEME_EXTRA_SINGLE_READ
          : LIGHT_PLUS_THEME_EXTRA_SINGLE
        : nav.repoType === 'production'
          ? VS_LIGHT_THEME_EXTRA_SINGLE_READ
          : VS_LIGHT_THEME_EXTRA_SINGLE;

    let themeDIff =
      LIGHT_PLUS_LANGUAGES.indexOf(this.lang?.toLowerCase()) > -1
        ? nav.repoType === 'production'
          ? LIGHT_PLUS_THEME_EXTRA_DIFF_READ
          : LIGHT_PLUS_THEME_EXTRA_DIFF
        : nav.repoType === 'production'
          ? VS_LIGHT_THEME_EXTRA_DIFF_READ
          : VS_LIGHT_THEME_EXTRA_DIFF;

    let originalExtensions = [...this.diffOriginalExtensions, themeDIff];
    let modifiedExtensions =
      this.lang === 'malloy' ||
      this.lang === 'malloysql' ||
      this.lang === 'malloynb'
        ? [
            ...this.diffModifiedExtensions,
            themeDIff,
            keymap.of([...this.malloyKeymap])
          ]
        : [...this.diffModifiedExtensions, themeDIff];

    if (isDefined(language)) {
      let loadedLanguage = await language.load(); // language.support
      let originalLoadedLanguage = await originalLanguage.load();

      if (this.file !== file) {
        return;
      }

      let modifiedLanguageConf = new Compartment();
      let originalLanguageConf = new Compartment();

      modifiedExtensions.push(modifiedLanguageConf.of(loadedLanguage));
      originalExtensions.push(originalLanguageConf.of(originalLoadedLanguage));
    }

    this.modifiedExtensions = modifiedExtensions;
    this.originalExtensions = originalExtensions;

    let isMproveConfigFile = this.file.fileId === MPROVE_CONFIG_FILENAME;

    let isInMproveDir =
      this.struct.mproveConfig.mproveDirValue === MPROVE_CONFIG_DIR_DOT_SLASH ||
      (isDefined(mdir) &&
        this.file.fileNodeId.split(mdir)[0] === `${this.nav.projectId}/`);

    let isBlockmlFile =
      BLOCKML_EXT_LIST.map(ex => ex.toString()).indexOf(dotExt) >= 0;

    let isMalloyFileWithModel =
      dotExt === ('.malloy' satisfies FileExtension) &&
      (this.struct.modelFilePaths ?? []).includes(this.file.fileNodeId);

    if (
      isMproveConfigFile ||
      (isInMproveDir && (isBlockmlFile || isMalloyFileWithModel))
    ) {
      this.showGoTo = true;

      this.refreshMarkers();
    } else {
      this.showGoTo = false;

      this.removeMarkers();
    }

    setTimeout(() => {
      if (this.file !== file) {
        return;
      }

      this.showDiff = true;
      this.cd.detectChanges();
    }, 0);
  }

  removeMarkers() {
    if (this.builderLeft !== 'Tree') {
      return;
    }

    this.diagnostics = [];
    this.createLinter();
  }

  refreshMarkers() {
    if (this.builderLeft !== 'Tree' || this.file?.isMissing) {
      return;
    }

    this.structQuery
      .select()
      .pipe(take(1))
      .subscribe(x => {
        this.struct = x;
      });

    let tempDoc = this.getEditorDocument();

    let errorMarkers: Diagnostic[] = [];

    this.struct.errors.forEach(error =>
      error.lines
        .filter(x => {
          let lineFileIdAr = x.fileId.split('/');
          lineFileIdAr.shift();

          let filePath = lineFileIdAr.join('/');

          let fileId = encodeFilePath({ filePath: filePath });
          return fileId === this.file.fileId;
        })
        .map(eLine => {
          if (eLine.lineNumber !== 0 && eLine.lineNumber <= tempDoc.lines) {
            let line = tempDoc.line(eLine.lineNumber);

            errorMarkers.push({
              from: line.from,
              to: line.to,
              message: `${error.title}: ${error.message}`,
              severity: 'error'
            });
          }
        })
    );

    this.diagnostics = errorMarkers;

    this.createLinter();
  }

  getEditorDocument() {
    let state = EditorState.create({ doc: this.content });
    return state.doc;
  }

  createLinter() {
    let linterExtension = linter((view: EditorView) => this.diagnostics);

    // also in setLanguage()
    this.mainExtensions =
      this.lang === 'malloy' ||
      this.lang === 'malloysql' ||
      this.lang === 'malloynb'
        ? [
            ...this.mainPrepExtensions,
            keymap.of([...this.malloyKeymap]),
            linterExtension
          ]
        : [...this.mainPrepExtensions, linterExtension];
  }

  onOriginalTextChanged() {
    // console.log('fileEditor - onOriginalTextChanged');

    if (this.builderLeft !== 'Tree') {
      this.highLightService.updateDocText({
        placeName: 'Original',
        docText: this.originalContent,
        shikiLanguage: this.lang?.toLowerCase(),
        shikiTheme: 'light-plus-extended',
        isThrottle: true
      });
    }
  }

  onTextChanged(item: { content: string }) {
    let { content } = item;

    if (content === this.content || !this.file?.isExist) {
      return;
    }

    this.content = content;

    this.autosave.edit({
      placeName: this.placeName,
      fileNodeId: this.file.fileNodeId,
      content: content
    });

    this.highlightContent();
  }

  highlightContent() {
    if (this.diagnostics.length > 0) {
      this.removeMarkers();
    }

    this.highLightService.updateDocText({
      placeName: this.placeName,
      docText: this.content,
      shikiLanguage: this.lang?.toLowerCase(),
      shikiTheme: 'light-plus-extended',
      isThrottle: true
    });
  }

  updateDockAndDispatchOriginal() {
    // console.log('fileEditor - updateDockAndDispatchOriginal - updateDocText');

    this.highLightService.updateDocText({
      placeName: 'Original',
      docText: this.originalContent,
      shikiLanguage: this.lang?.toLowerCase(),
      shikiTheme: 'light-plus-extended',
      isThrottle: false
    });

    let editorV = this.diffEditorRef.mergeView.a;

    let transaction = editorV.state.update({
      changes: {
        from: 0,
        to: editorV.state.doc.length,
        insert: editorV.state.doc.toString()
      },
      selection: editorV.state.selection,
      scrollIntoView: false
    });

    editorV.dispatch(transaction);
  }

  updateDockAndDispatch() {
    // console.log('fileEditor - updateDockAndDispatch - updateDocText');

    this.highLightService.updateDocText({
      placeName: this.placeName,
      docText: this.content,
      shikiLanguage: this.lang?.toLowerCase(),
      shikiTheme: 'light-plus-extended',
      isThrottle: false
    });

    let editorV =
      this.builderLeft === 'Tree'
        ? this.codeEditorRef?.view
        : this.diffEditorRef?.mergeView?.b;

    if (!editorV) {
      return;
    }

    let currentScrollTop = editorV.scrollDOM.scrollTop;

    let transaction = editorV.state.update({
      changes: {
        from: 0,
        to: editorV.state.doc.length,
        insert: editorV.state.doc.toString()
      },
      selection: editorV.state.selection,
      scrollIntoView: false
    });

    editorV.dispatch(transaction);

    requestAnimationFrame(() => {
      editorV.scrollDOM.scrollTop = currentScrollTop;
    });
  }

  moveMainEditorToLine() {
    setTimeout(() => {
      let editorView = this.codeEditorRef?.view;

      if (
        isDefinedAndNotEmpty(this.content) &&
        isDefined(this.line) &&
        isDefined(editorView)
      ) {
        let lineNumber = this.line;

        let lines = this.content.split('\n');

        if (lineNumber < 1 || lineNumber > lines.length) {
          return;
        }

        try {
          let line = editorView.state.doc.line(lineNumber);

          editorView.dispatch({
            selection: { anchor: line.from },
            effects: EditorView.scrollIntoView(line.from, { y: 'center' })
          });
        } catch (error) {
          console.warn(`Failed to scroll to line ${lineNumber}:`, error);
        }
      }
    }, 0);
  }

  goTo() {
    let uiState = this.uiQuery.getValue();

    let ar = this.file.name.split('.');
    let ext = ar.pop();
    let id = ar.join('.');
    let dotExt = `.${ext}`;

    if (dotExt === ('.store' satisfies FileExtension)) {
      this.navigateService.navigateToChart({
        modelId: id,
        chartId: EMPTY_CHART_ID
      });
    } else if (dotExt === ('.malloy' satisfies FileExtension)) {
      let models: ModelX[] = [];

      let nav = this.navQuery.getValue();

      let payload: ToBackendGetModelsRequest['input'] = {
        projectId: nav.projectId,
        repoId: nav.repoId,
        branchId: nav.branchId,
        envId: nav.envId
      };

      this.apiService
        .req({
          route: 'api/ToBackendGetModels',
          payload: payload
        })
        .pipe(
          tap(resp => {
            if (resp.type !== 'Success') {
              return;
            }

            let output: ToBackendGetModelsOutput = resp.output;

            models = output.models.filter(
              y => y.filePath === this.file.fileNodeId
            );

            if (
              models.length === 1 &&
              models.filter(x => x.hasAccess === true).length === 1
            ) {
              this.navigateService.navigateToChart({
                modelId: models[0].modelId,
                chartId: EMPTY_CHART_ID
              });
            } else {
              this.myDialogService.showMalloyModels({
                apiService: this.apiService,
                models: models
              });
            }
          }),
          this.spinnerService.appTrack()
        )
        .subscribe();
    } else if (dotExt === ('.report' satisfies FileExtension)) {
      this.navigateService.navigateToReport({ reportId: id });
    } else if (dotExt === ('.dashboard' satisfies FileExtension)) {
      this.navigateService.navigateToDashboard({
        dashboardId: id
      });
    } else if (dotExt === ('.chart' satisfies FileExtension)) {
      let nav = this.navQuery.getValue();

      let payload: ToBackendGetChartRequest['input'] = {
        projectId: nav.projectId,
        repoId: nav.repoId,
        branchId: nav.branchId,
        envId: nav.envId,
        chartId: id,
        timezone: uiState.timezone
      };

      this.apiService
        .req({
          route: 'api/ToBackendGetChart',
          payload: payload
        })
        .pipe(
          tap(resp => {
            if (resp.type !== 'Success') {
              return;
            }

            let output: ToBackendGetChartOutput = resp.output;

            this.memberQuery.update(output.userMember);

            if (isDefined(output.chart)) {
              this.navigateService.navigateToChart({
                modelId: output.chart.modelId,
                chartId: id
              });
            }
          }),
          take(1),
          this.spinnerService.appTrack()
        )
        .subscribe();
    }
  }

  closeFile(): void {
    void this.navigateService.navigateToBuilder({ isClosingMainFile: true });
  }

  canDeactivate(): Promise<boolean> {
    return this.autosave.flush();
  }

  ngOnDestroy() {
    this.workerTaskCompletedSubscription?.unsubscribe();

    this.autosave.close({ placeName: this.placeName });

    if (!this.secondFile) {
      this.fileQuery.reset();
    }
  }
}
