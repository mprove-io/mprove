import { Injectable } from '@angular/core';
import { createStore, select, withProps } from '@ngneat/elf';
import type { Member } from '#common/types/backend/parts/member';
import { BaseQuery } from './base.query';

export class ProjectUsersState {
  members: Member[];
  total: number;
}

let projectUsersState: ProjectUsersState = {
  members: [],
  total: 0
};

@Injectable({ providedIn: 'root' })
export class ProjectUsersQuery extends BaseQuery<ProjectUsersState> {
  members$ = this.store.pipe(select(state => state.members));
  total$ = this.store.pipe(select(state => state.total));

  constructor() {
    super(
      createStore(
        { name: 'project-users' },
        withProps<ProjectUsersState>(projectUsersState)
      )
    );
  }
}
