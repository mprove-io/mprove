import { Injectable } from '@angular/core';
import { NavQuery, type NavState } from '#front/app/queries/nav.query';

@Injectable()
export class RecentFilesService {
  private readonly pathsByBranch = new Map<string, string[]>();

  constructor(private navQuery: NavQuery) {}

  private get branchKey(): string {
    let nav: NavState = this.navQuery.getValue();

    let key: string = JSON.stringify([nav.projectId, nav.repoId, nav.branchId]);

    return key;
  }

  get paths(): string[] {
    let paths: string[] = this.pathsByBranch.get(this.branchKey) ?? [];

    return paths;
  }

  record(item: { path: string }): void {
    let { path } = item;

    let paths: string[] = this.paths.filter(previous => previous !== path);

    paths.unshift(path);

    this.pathsByBranch.set(this.branchKey, paths.slice(0, 10));
  }

  remove(item: { path: string }): void {
    let { path } = item;

    this.pathsByBranch.set(
      this.branchKey,
      this.paths.filter(previous => previous !== path)
    );
  }
}
