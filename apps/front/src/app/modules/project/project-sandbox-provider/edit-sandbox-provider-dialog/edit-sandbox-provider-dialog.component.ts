import { CommonModule } from '@angular/common';
import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  type ElementRef,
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
import type { ToBackendSetProjectSandboxProviderOutput } from '#common/types/backend/routes/projects/set-project-sandbox-provider/set-project-sandbox-provider-output';
import type { ToBackendSetProjectSandboxProviderRequest } from '#common/types/backend/routes/projects/set-project-sandbox-provider/set-project-sandbox-provider-request';
import { SharedModule } from '#front/app/modules/shared/shared.module';
import { ProjectQuery } from '#front/app/queries/project.query';
import { ApiService } from '#front/app/services/api.service';
import { SpinnerService } from '#front/app/services/spinner.service';

export type EditSandboxProviderDialogData = {
  apiService: ApiService;
  projectId: string;
};

@Component({
  selector: 'm-edit-sandbox-provider-dialog',
  templateUrl: './edit-sandbox-provider-dialog.component.html',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CommonModule, SharedModule, ReactiveFormsModule]
})
export class EditSandboxProviderDialogComponent implements OnInit {
  @HostListener('window:keyup.esc')
  onEscKeyUp() {
    this.ref.close();
  }

  @ViewChild('apiKeyInput') apiKeyInputElement: ElementRef;
  editSandboxProviderForm: FormGroup<{
    apiKey: FormControl<string>;
  }>;

  constructor(
    private spinnerService: SpinnerService,
    public ref: DialogRef<EditSandboxProviderDialogData>,
    private fb: FormBuilder,
    private projectQuery: ProjectQuery
  ) {}

  ngOnInit() {
    this.editSandboxProviderForm = this.fb.group({
      apiKey: this.fb.control<string>('', [
        Validators.required,
        Validators.maxLength(1000)
      ])
    });
    setTimeout(() => this.apiKeyInputElement.nativeElement.focus(), 0);
  }

  save() {
    let apiKey: FormControl<string> =
      this.editSandboxProviderForm.controls.apiKey;

    apiKey.setValue(apiKey.value?.trim());
    apiKey.markAsTouched();

    if (this.editSandboxProviderForm.invalid) {
      return;
    }

    this.ref.close();
    let payload: ToBackendSetProjectSandboxProviderRequest['input'] = {
      projectId: this.ref.data.projectId,
      e2bApiKey: apiKey.value
    };
    this.ref.data.apiService
      .req({
        route: 'api/ToBackendSetProjectSandboxProvider',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendSetProjectSandboxProviderOutput = resp.output;

          this.projectQuery.update(output.project);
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
