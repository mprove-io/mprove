import { Component, Input, type OnChanges, output } from '@angular/core';
import type { MergeDraftFileApi } from '#common/types/backend/parts/merge-draft/merge-draft-file-api';
import type { DiskFileChange } from '#common/types/disk/parts/file/disk-file-change';
import type { BuilderLeft } from '#common/types/front/builder/builder-left';
import type { FileItem } from '#common/types/front/builder/file-item';
import { getFileItems } from '#front/app/functions/get-file-items';
import { DeleteIconComponent } from '#front/app/modules/shared/icons/delete-icon/delete-icon.component';
import { OverflowTooltipDirective } from '#front/app/modules/shared/overflow-tooltip.directive';
import {
  SearchablePickerComponent,
  type SearchablePickerOption
} from '#front/app/modules/shared/searchable-picker/searchable-picker.component';
import type { FileState } from '#front/app/queries/file.query';
import { RepoQuery, type RepoState } from '#front/app/queries/repo.query';
import { UiQuery } from '#front/app/queries/ui.query';
import { NavigateService } from '#front/app/services/navigate.service';
import { FileAutosaveService } from '../file-autosave.service';
import { type FileView, RecentFilesService } from './recent-files.service';

@Component({
  selector: 'm-editor-file-picker',
  imports: [
    SearchablePickerComponent,
    OverflowTooltipDirective,
    DeleteIconComponent
  ],
  template: `
    <div
      class="group/file light-toolbar-hover flex min-w-0 items-center"
    >
      <m-searchable-picker
        class="inline-flex min-w-0"
        label="File"
        align="start"
        [searchPlaceholder]="
          view === 'Tree' || view === 'ResolveFiles'
            ? 'Search files'
            : 'Search changed files'
        "
        [emptyMessage]="isSearching ? 'No matching files' : ''"
        popupPaddingInline="8px"
        popupWidth="min(24rem, calc(100vw - 1rem))"
        resultListMaxHeight="min(28rem, 65dvh)"
        [isResultListScrollable]="isSearching"
        [options]="isSearching ? options : recentOptions"
        [showSelectedSummary]="false"
        [optionTemplate]="fileRow"
        [optionActionTemplate]="isSearching ? undefined : recentAction"
        [isOptionActionAlwaysVisible]="true"
        [value]="selectedMerge?.path ?? (isSecond ? file?.fileNodeId : file?.fileId)"
        [triggerTemplate]="filename"
        [useToolbarTextStyle]="true"
        [isDisabled]="isBusy"
        [optionClass]="isSearching ? '!min-h-12 !py-2' : '!min-h-12 !py-1'"
        (opened)="loadOptions()"
        (searchChange)="isSearching = !!$event.trim()"
        (valueChange)="select({ value: $event })"
      ></m-searchable-picker>
      <ng-template #filename>
        <span
          class="truncate text-lg text-[#626978]"
          [title]="selectedPath"
        >
          {{ selectedMerge?.path.split('/').pop() ?? file?.name ?? 'Recent Files' }}
        </span>
      </ng-template>
      <ng-template #fileRow let-option>
        @let slash = option.label.lastIndexOf('/');
        <span class="flex min-w-0 flex-1 items-center gap-3 text-base leading-5">
          <span mOverflowTooltip class="max-w-full shrink-0 truncate text-[#626978]">
            {{ option.label.slice(slash + 1) }}
          </span>
          @if (slash > 0) {
            <span
              mOverflowTooltip
              dir="rtl"
              class="text-s400 min-w-0 flex-1 truncate text-left"
            >
              <bdi dir="ltr">{{ option.label.slice(0, slash) }}</bdi>
            </span>
          }
        </span>
      </ng-template>
      <ng-template #recentAction let-option>
        <button
          type="button"
          class="catalog-row-action text-s500 hover:text-s1 rounded-m-md flex size-8 items-center justify-center"
          [attr.aria-label]="'Remove ' + option.label + ' from recent files'"
          title="Remove from recent files"
          (click)="removeRecent({ path: option.label })"
        >
          <m-delete-icon></m-delete-icon>
        </button>
      </ng-template>
      <div
        class="shrink-0 opacity-0 group-hover/file:opacity-100 group-focus-within/file:opacity-100 [@media(hover:none)]:opacity-100"
      >
        <ng-content></ng-content>
      </div>
    </div>
  `
})
export class EditorFilePickerComponent implements OnChanges {
  @Input() file?: FileState;
  @Input() builderLeft?: BuilderLeft;
  @Input() isSecond = false;
  @Input() mergeFiles?: MergeDraftFileApi[];
  @Input() mergeView?: FileView;
  @Input() selectedMerge?: MergeDraftFileApi;
  @Input() isBusy = false;

  readonly mergeSelected = output<MergeDraftFileApi>();

  options: SearchablePickerOption[] = [];
  recentOptions: SearchablePickerOption[] = [];
  isSearching = false;
  selectedPath: string;

  constructor(
    private recentFiles: RecentFilesService,
    private autosave: FileAutosaveService,
    private repoQuery: RepoQuery,
    private uiQuery: UiQuery,
    private navigateService: NavigateService
  ) {}

  get view(): FileView {
    let view: FileView =
      this.mergeView ?? (this.isSecond ? 'Tree' : this.builderLeft);

    return view;
  }

  ngOnChanges(): void {
    this.selectedPath =
      this.selectedMerge?.path ??
      this.file?.fileNodeId?.split('/').slice(1).join('/');
  }

  loadOptions(): void {
    this.isSearching = false;

    this.options = this.mergeFiles
      ? this.mergeFiles.map(file => ({ value: file.path, label: file.path }))
      : this.getRepoOptions();

    this.options.sort((a, b) =>
      a.label > b.label ? 1 : b.label > a.label ? -1 : 0
    );

    let optionByPath: Map<string, SearchablePickerOption> = new Map(
      this.options.map(option => [option.label, option])
    );

    let paths: string[] =
      this.recentFiles.state({ view: this.view })?.recentPaths ?? [];

    this.recentOptions = paths
      .filter(path => path !== this.selectedPath && optionByPath.has(path))
      .map(path => optionByPath.get(path));
  }

  removeRecent(item: { path: string }): void {
    let { path } = item;

    this.recentFiles.remove({ view: this.view, path: path });

    this.recentOptions = this.recentOptions.filter(
      option => option.label !== path
    );
  }

  private getRepoOptions(): SearchablePickerOption[] {
    let repo: RepoState = this.repoQuery.getValue();

    let files: FileItem[] | DiskFileChange[] =
      this.isSecond || this.builderLeft === 'Tree'
        ? getFileItems({ nodes: repo.nodes })
        : this.builderLeft === 'ChangesToCommit'
          ? repo.changesToCommit
          : repo.changesToPush;

    let options: SearchablePickerOption[] = files.map(file => ({
      value:
        this.isSecond && 'fileNodeId' in file ? file.fileNodeId : file.fileId,
      label: file.parentPath
        ? `${file.parentPath}/${file.fileName}`
        : file.fileName
    }));

    return options;
  }

  async select(item: { value: string }): Promise<void> {
    let { value } = item;

    if (this.mergeFiles) {
      let file: MergeDraftFileApi = this.mergeFiles.find(x => x.path === value);

      if (file) {
        this.mergeSelected.emit(file);
      }
    } else if (this.isSecond) {
      if (await this.autosave.flush()) {
        this.uiQuery.updatePart({ secondFileNodeId: value });
      }
    } else {
      await this.navigateService.navigateToFileLine({
        builderLeft: this.builderLeft,
        encodedFileId: value
      });
    }
  }
}
