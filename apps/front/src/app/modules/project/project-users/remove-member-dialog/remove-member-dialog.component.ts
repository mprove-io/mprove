import { CommonModule } from '@angular/common';
import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  HostListener,
  OnInit
} from '@angular/core';
import { DialogRef } from '@ngneat/dialog';
import { take, tap } from 'rxjs/operators';
import type { ToBackendDeleteMemberRequest } from '#common/types/backend/routes/members/delete-member/delete-member-request';
import { ProjectUsersQuery } from '#front/app/queries/project-users.query';
import { ApiService } from '#front/app/services/api.service';
import { SpinnerService } from '#front/app/services/spinner.service';

export type RemoveMemberDialogData = {
  apiService: ApiService;
  projectId: string;
  memberId: string;
  email: string;
};

@Component({
  selector: 'm-remove-member-dialog',
  templateUrl: './remove-member-dialog.component.html',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule]
})
export class RemoveMemberDialogComponent implements OnInit {
  @HostListener('window:keyup.esc')
  onEscKeyUp() {
    this.ref.close();
  }

  constructor(
    private spinnerService: SpinnerService,
    public ref: DialogRef<RemoveMemberDialogData>,
    private projectUsersQuery: ProjectUsersQuery
  ) {}

  ngOnInit(): void {
    setTimeout(() => {
      (document.activeElement as HTMLElement).blur();
    }, 0);
  }

  remove() {
    this.ref.close();

    let payload: ToBackendDeleteMemberRequest['input'] = {
      projectId: this.ref.data.projectId,
      memberId: this.ref.data.memberId
    };

    let apiService: ApiService = this.ref.data.apiService;

    apiService
      .req({
        route: 'api/ToBackendDeleteMember',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let projectUsersState = this.projectUsersQuery.getValue();

          this.projectUsersQuery.update({
            members: projectUsersState.members.filter(
              x =>
                x.memberId !== this.ref.data.memberId ||
                x.projectId !== this.ref.data.projectId
            ),
            total: projectUsersState.total
          });
        }),
        take(1),
        this.spinnerService.appTrack()
      )
      .subscribe();
  }

  cancel() {
    this.ref.close();
  }
}
