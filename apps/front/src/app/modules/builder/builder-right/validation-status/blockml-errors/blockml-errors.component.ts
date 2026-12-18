import {
  IActionMapping,
  TreeComponent,
  TreeNode
} from '@ali-hm/angular-tree-component';
import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnDestroy,
  Output,
  ViewChild
} from '@angular/core';
import { Subscription } from 'rxjs';
import { take, tap } from 'rxjs/operators';
import { MPROVE_CONFIG_FILENAME } from '#common/constants/top';
import { decodeFilePath } from '#common/functions/decode-file-path/decode-file-path';
import { encodeFilePath } from '#common/functions/encode-file-path/encode-file-path';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isDefinedAndNotEmpty } from '#common/functions/is-defined-and-not-empty/is-defined-and-not-empty';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import { makeId } from '#common/functions/make-id/make-id';
import type { ErTitle } from '#common/types/blockml/diagnostics/er-title';
import type { FileExtension } from '#common/types/blockml/parts/file/file-extension';
import type { DiskFileLine } from '#common/types/disk/parts/file/disk-file-line';
import type { FileItem } from '#common/types/front/builder/file-item';
import { getFileItems } from '#front/app/functions/get-file-items';
import { FileQuery } from '#front/app/queries/file.query';
import { NavQuery } from '#front/app/queries/nav.query';
import { RepoQuery } from '#front/app/queries/repo.query';
import { StructQuery, StructState } from '#front/app/queries/struct.query';
import { MyDialogService } from '#front/app/services/my-dialog.service';
import { NavigateService } from '#front/app/services/navigate.service';
import { getValidationLines } from './get-validation-lines';
import { groupMalloyErrors } from './group-malloy-errors';

export type ErrorDescription = {
  message: string;
  lines: DiskFileLine[];
};

export type ErrorReporter = { name: string; message: string };

type ErrorFileGroup = {
  label: string;
  extension?: FileExtension;
  files: BmlErrorsNode[];
};

export class BmlErrorsNode {
  title: string;
  message?: string;
  reporters?: ErrorReporter[];
  descriptions: ErrorDescription[];
  id: string;
  name: string;
  isError: boolean;
  isHeader?: boolean;
  isExpanded?: boolean;
  children: BmlErrorsNode[];
}

@Component({
  standalone: false,
  selector: 'm-blockml-errors',
  templateUrl: './blockml-errors.component.html',
  styleUrls: ['blockml-errors.component.scss']
})
export class BlockmlErrorsComponent implements OnDestroy {
  @Input() isEditor: boolean;
  @Input() needSave: boolean;
  @Input() isProduction: boolean;

  @Output() validateClick = new EventEmitter<void>();
  @Input() isDraft = false;
  @Output() draftLine = new EventEmitter<DiskFileLine>();

  nodes: BmlErrorsNode[];

  struct: StructState;
  struct$ = this.structQuery.select().pipe(
    tap(x => {
      this.struct = x;

      let nodes: BmlErrorsNode[] = [];

      x.errors.forEach(error => {
        let errorId: string = makeId();

        if (error.lines.length > 0) {
          getValidationLines({ error: error }).forEach(line => {
            let message: string = line.message ?? error.message;

            let newErrorNode: BmlErrorsNode = {
              title: error.title,
              message: error.message,
              descriptions: [{ message: message, lines: [line] }],
              id: errorId,
              name: null,
              isError: true,
              children: []
            };

            let node = nodes.find(y => y.id === line.fileId);

            if (isUndefined(node)) {
              let newNode: BmlErrorsNode = {
                id: line.fileId,
                name: line.fileName,
                title: undefined,
                descriptions: [],
                children: [newErrorNode],
                isError: false
              };

              nodes.push(newNode);
            } else {
              let eNode = node.children.find(k => k.id === errorId);

              if (isDefined(eNode)) {
                let description: ErrorDescription = eNode.descriptions.find(
                  entry => entry.message === message
                );

                if (isUndefined(description)) {
                  eNode.descriptions.push({ message: message, lines: [line] });
                } else if (
                  description.lines.findIndex(
                    entry => entry.lineNumber === line.lineNumber
                  ) < 0
                ) {
                  description.lines.push(line);
                }
              } else {
                node.children.push(newErrorNode);
              }
            }
          });
        } else {
          let newErrorNode: BmlErrorsNode = {
            title: error.title,
            message: error.message,
            descriptions: [{ message: error.message, lines: [] }],
            id: errorId,
            name: null,
            isError: true,
            children: []
          };

          let newNode: BmlErrorsNode = {
            id: undefined,
            name:
              error.title === ('MPROVE_CONFIG_NOT_FOUND' satisfies ErTitle)
                ? MPROVE_CONFIG_FILENAME
                : 'No file',
            title: undefined,
            descriptions: [],
            children: [newErrorNode],
            isError: false
          };

          nodes.push(newNode);
        }
      });

      nodes.forEach(file => groupMalloyErrors({ file: file }));

      this.nodes = this.groupErrorFiles({ files: nodes });

      this.cd.detectChanges();
    })
  );

  actionMapping: IActionMapping = {
    mouse: {}
  };

  treeOptions = {
    actionMapping: this.actionMapping,
    displayField: 'name'
  };

  @ViewChild('itemsTree') itemsTree: TreeComponent;

  expandLevel$: Subscription;

  fileNodeId: string;

  file$ = this.fileQuery.select().pipe(
    tap(x => {
      if (isUndefined(x.fileId)) {
        this.fileNodeId = undefined;
        this.cd.detectChanges();
        return;
      }

      let projectId;

      this.navQuery
        .select()
        .pipe(
          tap(y => {
            projectId = y.projectId;
          }),
          take(1)
        )
        .subscribe();

      let filePath = decodeFilePath({ filePath: x.fileId });

      let fIdAr = filePath.split('/');

      this.fileNodeId = [projectId, ...fIdAr].join('/');
      this.cd.detectChanges();
    })
  );

  constructor(
    private fileQuery: FileQuery,
    private repoQuery: RepoQuery,
    private structQuery: StructQuery,
    private myDialogService: MyDialogService,
    private navigateService: NavigateService,
    private navQuery: NavQuery,
    private cd: ChangeDetectorRef
  ) {}

  treeOnInitialized() {
    if (this.nodes.length === 0) {
      return;
    }

    this.expandLevel$ = this.fileQuery
      .select()
      .pipe(
        tap(x => {
          let projectId: string;
          this.navQuery.projectId$
            .pipe(
              tap(y => {
                projectId = y;
              }),
              take(1)
            )
            .subscribe();

          if (isDefined(x.fileId)) {
            let filePath = decodeFilePath({ filePath: x.fileId });

            let fileIdAr = filePath.split('/');

            let fileId = [projectId, ...fileIdAr].join('/');

            let node = this.itemsTree.treeModel.getNodeById(fileId);

            if (isDefined(node)) {
              node.parent.expand();
            }
          }

          this.cd.detectChanges();
        })
      )
      .subscribe();
  }

  treeOnUpdateData() {}

  nodeOnClick(node: TreeNode) {
    node.toggleExpanded();
  }

  openReporter(item: { name: string }): void {
    let { name } = item;

    if (this.isDraft) {
      this.draftLine.emit({ fileName: name, fileId: '', lineNumber: 1 });

      return;
    }

    let files: FileItem[] = getFileItems({
      nodes: this.repoQuery.getValue().nodes
    });

    let file: FileItem = files.find(entry => entry.fileName === name);

    if (isDefined(file)) {
      void this.navigateService.navigateToFileLine({
        builderLeft: 'Tree',
        encodedFileId: file.fileId
      });
    }
  }

  showLog(item: { message: string }): void {
    let { message } = item;

    this.myDialogService.showMalloyCompilationLog({ message: message });
  }

  groupErrorFiles(item: { files: BmlErrorsNode[] }): BmlErrorsNode[] {
    let { files } = item;

    let configGroup: ErrorFileGroup = { label: 'Config', files: [] };

    let groups: ErrorFileGroup[] = [
      { label: 'Spaces', extension: '.space', files: [] },
      { label: 'Schemas', extension: '.schema', files: [] },
      { label: 'Malloy', extension: '.malloy', files: [] },
      { label: 'Stores', extension: '.store', files: [] },
      { label: 'Reports', extension: '.report', files: [] },
      { label: 'Dashboards', extension: '.dashboard', files: [] },
      { label: 'Charts', extension: '.chart', files: [] },
      { label: 'Other', files: [] }
    ];

    files.forEach(file => {
      if (file.name === MPROVE_CONFIG_FILENAME) {
        configGroup.files.push(file);

        return;
      }

      let group: ErrorFileGroup = groups.find(
        entry =>
          isUndefined(entry.extension) || file.id?.endsWith(entry.extension)
      );

      group.files.push(file);
    });

    let nodes: BmlErrorsNode[] = [];

    [configGroup, ...groups].forEach(group => {
      if (group.files.length > 0) {
        nodes.push({
          id: `header:${group.label}`,
          name: group.label,
          title: undefined,
          isHeader: true,
          isExpanded: nodes.length === 0,
          isError: false,
          descriptions: [],
          children: group.files
        });
      }
    });

    return nodes;
  }

  goToFileLine(line: DiskFileLine) {
    if (this.isDraft) {
      this.draftLine.emit(line);

      return;
    }

    if (isDefinedAndNotEmpty(line.fileId)) {
      let lineFileIdAr = line.fileId.split('/');
      lineFileIdAr.shift();

      let filePath = lineFileIdAr.join('/');

      let fileId = encodeFilePath({ filePath: filePath });

      this.navigateService.navigateToFileLine({
        builderLeft: 'Tree',
        encodedFileId: fileId,
        lineNumber: line.lineNumber
      });
    }
  }

  ngOnDestroy() {
    this.expandLevel$?.unsubscribe();
  }
}
