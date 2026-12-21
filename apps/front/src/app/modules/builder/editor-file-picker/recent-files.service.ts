import { Injectable } from '@angular/core';
import type { BuilderFileState } from '#common/types/backend/parts/ui/builder-file-state';
import { builderLeftValues } from '#common/types/front/builder/builder-left';
import { NavQuery, type NavState } from '#front/app/queries/nav.query';
import { UiQuery } from '#front/app/queries/ui.query';
import { UiService } from '#front/app/services/ui.service';

const fileViewValues = [
  ...builderLeftValues,
  'ResolveFiles',
  'ResolveChanges'
] as const;

export type FileView = (typeof fileViewValues)[number];

@Injectable()
export class RecentFilesService {
  private readonly changeViews = new Map<string, BuilderFileState>();

  private isSaving = false;

  private isSavePending = false;

  constructor(
    private navQuery: NavQuery,
    private uiQuery: UiQuery,
    private uiService: UiService
  ) {}

  private key(item: { view: FileView }): string {
    let { view } = item;

    let nav: NavState = this.navQuery.getValue();

    let key: string = JSON.stringify([
      nav.projectId,
      nav.repoId,
      nav.branchId,
      view
    ]);

    return key;
  }

  state(item: { view: FileView }): BuilderFileState {
    let { view } = item;

    let state: BuilderFileState =
      view === 'Tree'
        ? this.uiService.builderFileState
        : this.changeViews.get(this.key({ view: view }));

    return state;
  }

  select(item: {
    view: FileView;
    fileId?: string;
    path?: string;
    secondFileNodeId?: string;
  }): void {
    let { view, fileId, path, secondFileNodeId } = item;

    let previous: BuilderFileState = this.state({ view: view });

    if (
      previous &&
      (previous.fileId ?? undefined) === fileId &&
      (previous.secondFileNodeId ?? undefined) === secondFileNodeId
    ) {
      return;
    }

    let paths: string[] = previous?.recentPaths ?? [];

    [
      fileId && previous?.fileId !== fileId ? path : undefined,
      previous?.secondFileNodeId !== secondFileNodeId
        ? secondFileNodeId?.split('/').slice(1).join('/')
        : undefined
    ].forEach(selectedPath => {
      if (selectedPath) {
        paths = [selectedPath, ...paths.filter(x => x !== selectedPath)];
      }
    });

    this.save({
      view: view,
      fileId: fileId,
      secondFileNodeId: secondFileNodeId,
      paths: paths
    });
  }

  private save(item: {
    view: FileView;
    fileId?: string;
    secondFileNodeId?: string;
    paths: string[];
  }): void {
    let { view, fileId, secondFileNodeId, paths } = item;

    let nav: NavState = this.navQuery.getValue();

    let state: BuilderFileState = {
      projectId: nav.projectId,
      fileId: fileId ?? null,
      secondFileNodeId: secondFileNodeId ?? null,
      recentPaths: paths.slice(0, 10)
    };

    if (view !== 'Tree') {
      this.changeViews.set(this.key({ view: view }), state);

      return;
    }

    let states: BuilderFileState[] =
      this.uiQuery.getValue().builderFileStates ?? [];

    this.uiQuery.updatePart({
      builderFileStates: [
        state,
        ...states.filter(x => x.projectId !== nav.projectId)
      ].slice(0, 50)
    });

    void this.persist();
  }

  private async persist(): Promise<void> {
    this.isSavePending = true;

    if (this.isSaving) {
      return;
    }

    this.isSaving = true;

    try {
      while (this.isSavePending) {
        this.isSavePending = false;

        await this.uiService.setUserUi({});
      }
    } finally {
      this.isSaving = false;
    }
  }

  remove(item: { view: FileView; path: string }): void {
    let { view, path } = item;

    let state: BuilderFileState = this.state({ view: view });

    if (!state) {
      return;
    }

    this.save({
      view: view,
      fileId: state.fileId,
      secondFileNodeId: state.secondFileNodeId,
      paths: state.recentPaths.filter(previous => previous !== path)
    });
  }
}
