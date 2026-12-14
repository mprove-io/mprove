import { Component, Input, type OnChanges } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import type { ConnectionType } from '#common/types/backend/parts/connection-parts/connection-type';
import type { ProjectConnectionOptions } from '#common/types/backend/parts/connection-parts/project-connection-options';
import { SharedModule } from '#front/app/modules/shared/shared.module';
import { ValidationService } from '#front/app/services/validation.service';

@Component({
  selector: 'm-connection-sandbox',
  standalone: true,
  imports: [ReactiveFormsModule, SharedModule],
  templateUrl: './connection-sandbox.component.html'
})
export class ConnectionSandboxComponent implements OnChanges {
  @Input({ required: true }) connectionType: ConnectionType;

  @Input() options?: ProjectConnectionOptions;

  readonly isProvideCredentials = new FormControl(false, { nonNullable: true });

  readonly extraHost = new FormControl('', { nonNullable: true });

  readonly extraPort = new FormControl('', {
    nonNullable: true,
    validators: [
      ValidationService.integerOrEmptyValidator,
      Validators.min(1),
      Validators.max(65535)
    ]
  });

  isSubmitted = false;

  ngOnChanges(): void {
    this.isSubmitted = false;
    this.isProvideCredentials.reset(
      this.options?.isProvideCredentialsToSandbox === true
    );

    let { postgres, mysql, presto, trino, databricks } = this.options ?? {};

    this.extraHost.reset(
      postgres?.extraHost ??
        mysql?.extraHost ??
        presto?.extraServer ??
        trino?.extraServer ??
        databricks?.extraHost ??
        ''
    );
    this.extraPort.reset(
      (
        postgres?.extraPort ??
        mysql?.extraPort ??
        presto?.extraPort
      )?.toString() ?? ''
    );
  }

  get isPortSupported(): boolean {
    return (
      this.connectionType === 'PostgreSQL' ||
      this.connectionType === 'MySQL' ||
      this.connectionType === 'Presto'
    );
  }

  get isHostSupported(): boolean {
    return (
      this.isPortSupported ||
      this.connectionType === 'Databricks' ||
      this.connectionType === 'Trino'
    );
  }

  get isExtraTestEnabled(): boolean {
    return (
      this.isHostSupported &&
      this.extraHost.value.trim() !== '' &&
      (!this.isPortSupported || this.extraPort.value.trim() !== '')
    );
  }

  get isPairInvalid(): boolean {
    return (
      this.isPortSupported &&
      (this.extraHost.value.trim() !== '') !== (this.extraPort.value !== '')
    );
  }

  validate(): boolean {
    this.isSubmitted = true;
    this.extraPort.markAsTouched();

    return (
      !this.isPairInvalid && (!this.isPortSupported || this.extraPort.valid)
    );
  }

  get extraHostValue(): string {
    let host: string = this.extraHost.value.trim() || undefined;

    return host;
  }

  get extraPortValue(): number {
    let port: number =
      this.extraPort.value === '' ? undefined : Number(this.extraPort.value);

    return port;
  }
}
