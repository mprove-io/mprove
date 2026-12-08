import { CommonModule } from '@angular/common';
import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  ElementRef,
  HostListener,
  OnInit,
  ViewChild
} from '@angular/core';
import {
  FormBuilder,
  type FormControl,
  type FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { DialogRef } from '@ngneat/dialog';
import { take, tap } from 'rxjs/operators';
import type { ToBackendCreateMemberOutput } from '#common/types/backend/routes/members/create-member/create-member-output';
import type { ToBackendCreateMemberRequest } from '#common/types/backend/routes/members/create-member/create-member-request';
import { SharedModule } from '#front/app/modules/shared/shared.module';
import { ProjectUsersQuery } from '#front/app/queries/project-users.query';
import { ApiService } from '#front/app/services/api.service';
import { SpinnerService } from '#front/app/services/spinner.service';

export type InviteMemberDialogData = {
  apiService: ApiService;
  projectId: string;
};

@Component({
  selector: 'm-invite-member-dialog',
  templateUrl: './invite-member-dialog.component.html',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, ReactiveFormsModule, SharedModule]
})
export class InviteMemberDialogComponent implements OnInit {
  @HostListener('window:keyup.esc')
  onEscKeyUp() {
    this.ref.close();
  }

  @ViewChild('email') emailElement: ElementRef;

  inviteMemberForm: FormGroup<{
    email: FormControl<string>;
  }>;

  constructor(
    private spinnerService: SpinnerService,
    public ref: DialogRef<InviteMemberDialogData>,
    private fb: FormBuilder,
    private projectUsersQuery: ProjectUsersQuery
  ) {}

  ngOnInit() {
    this.inviteMemberForm = this.fb.group({
      email: this.fb.control<string>(undefined, [
        Validators.required,
        Validators.email,
        Validators.maxLength(255)
      ])
    });

    setTimeout(() => {
      this.emailElement.nativeElement.focus();
    }, 0);
  }

  invite() {
    this.inviteMemberForm.markAllAsTouched();

    if (!this.inviteMemberForm.valid) {
      return;
    }

    this.ref.close();

    let payload: ToBackendCreateMemberRequest['input'] = {
      projectId: this.ref.data.projectId,
      email: this.inviteMemberForm.value.email
    };

    let apiService: ApiService = this.ref.data.apiService;

    apiService
      .req({
        route: 'api/ToBackendCreateMember',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendCreateMemberOutput = resp.output;

          let member = output.member;
          let projectUsersState = this.projectUsersQuery.getValue();

          this.projectUsersQuery.update({
            members: [...projectUsersState.members, member],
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
