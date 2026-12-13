import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  HostListener,
  OnInit
} from '@angular/core';
import {
  type FormArray,
  FormBuilder,
  type FormControl,
  type FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { DialogRef } from '@ngneat/dialog';
import { TippyDirective } from '@ngneat/helipopper';
import { UiSwitchModule } from 'ngx-ui-switch';
import { take, tap } from 'rxjs/operators';
import { isDefined } from '#common/functions/is-defined/is-defined';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { ConnectionOptions } from '#common/types/backend/parts/connection-parts/connection-options';
import type { ConnectionType } from '#common/types/backend/parts/connection-parts/connection-type';
import type { DatabricksAuthType } from '#common/types/backend/parts/connection-parts/databricks-auth-type';
import type { TestConnectionResult } from '#common/types/backend/parts/connections/test-connection-result';
import type { ProjectConnection } from '#common/types/backend/parts/project-connection';
import type { ToBackendEditConnectionOutput } from '#common/types/backend/routes/connections/edit-connection/edit-connection-output';
import type { ToBackendEditConnectionRequest } from '#common/types/backend/routes/connections/edit-connection/edit-connection-request';
import type { ToBackendTestConnectionOutput } from '#common/types/backend/routes/connections/test-connection/test-connection-output';
import type { ToBackendTestConnectionRequest } from '#common/types/backend/routes/connections/test-connection/test-connection-request';
import { SharedModule } from '#front/app/modules/shared/shared.module';
import { ConnectionsQuery } from '#front/app/queries/connections.query';
import { ApiService } from '#front/app/services/api.service';
import { SpinnerService } from '#front/app/services/spinner.service';
import { ValidationService } from '#front/app/services/validation.service';
import type { KeyValueFormControls } from '#front/app/types/forms/key-value-form-controls';
import type { ScopeFormControls } from '#front/app/types/forms/scope-form-controls';

export type EditConnectionDialogData = {
  apiService: ApiService;
  connection: ProjectConnection;
};

@Component({
  selector: 'm-edit-connection-dialog',
  templateUrl: './edit-connection-dialog.component.html',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    SharedModule,
    UiSwitchModule,
    TippyDirective
  ]
})
export class EditConnectionDialogComponent implements OnInit {
  readonly databricksAuthTypeOAuthM2M: DatabricksAuthType = 'OAuthM2M';
  readonly databricksAuthTypePersonalAccessToken: DatabricksAuthType =
    'PersonalAccessToken';

  @HostListener('window:keyup.esc')
  onEscKeyUp() {
    this.ref.close();
  }

  dataItem: EditConnectionDialogData = this.ref.data;

  editBigqueryForm: FormGroup<{
    serviceAccountCredentials: FormControl<string>;
    bigqueryQuerySizeLimitGb: FormControl<string | number>;
  }>;
  // editClickhouseForm: FormGroup;
  editDatabricksForm: FormGroup<{
    authType: FormControl<DatabricksAuthType>;
    host: FormControl<string>;
    internalHost: FormControl<string>;
    path: FormControl<string>;
    token: FormControl<string>;
    oauthClientId: FormControl<string>;
    oauthClientSecret: FormControl<string>;
    defaultCatalog: FormControl<string>;
    defaultSchema: FormControl<string>;
  }>;
  editMotherduckForm: FormGroup<{
    motherduckToken: FormControl<string>;
    database: FormControl<string>;
  }>;

  editPostgresForm: FormGroup<{
    host: FormControl<string>;
    internalHost: FormControl<string>;
    port: FormControl<string | number>;
    internalPort: FormControl<string | number>;
    database: FormControl<string>;
    username: FormControl<string>;
    password: FormControl<string>;
  }>;

  editMysqlForm: FormGroup<{
    host: FormControl<string>;
    internalHost: FormControl<string>;
    port: FormControl<string | number>;
    internalPort: FormControl<string | number>;
    database: FormControl<string>;
    user: FormControl<string>;
    password: FormControl<string>;
  }>;

  editTrinoForm: FormGroup<{
    server: FormControl<string>;
    internalServer: FormControl<string>;
    catalog: FormControl<string>;
    schema: FormControl<string>;
    user: FormControl<string>;
    password: FormControl<string>;
  }>;

  editPrestoForm: FormGroup<{
    server: FormControl<string>;
    internalServer: FormControl<string>;
    port: FormControl<string | number>;
    internalPort: FormControl<string | number>;
    catalog: FormControl<string>;
    schema: FormControl<string>;
    user: FormControl<string>;
    password: FormControl<string>;
  }>;

  editSnowflakeForm: FormGroup<{
    account: FormControl<string>;
    warehouse: FormControl<string>;
    database: FormControl<string>;
    username: FormControl<string>;
    password: FormControl<string>;
  }>;

  editApiForm: FormGroup<{
    baseUrl: FormControl<string>;
    headers: FormArray<FormGroup<KeyValueFormControls>>;
  }>;

  editGoogleApiForm: FormGroup<{
    serviceAccountCredentials: FormControl<string>;
    baseUrl: FormControl<string>;
    headers: FormArray<FormGroup<KeyValueFormControls>>;
    scopes: FormArray<FormGroup<ScopeFormControls>>;
  }>;

  // isClickhouseSSL = true;
  isPostgresSSL = true;
  isMotherduckAttachModeSingle = true;
  isMotherduckAccessModeReadOnly = true;

  // typeClickHouse = 'ClickHouse';

  databricksAuthTypes: DatabricksAuthType[] = [
    'OAuthM2M',
    'PersonalAccessToken'
  ];

  isInternalPairErrorShown = false;

  testConnectionResult: TestConnectionResult;
  testInternalHostResult: TestConnectionResult;

  constructor(
    private spinnerService: SpinnerService,
    public ref: DialogRef<EditConnectionDialogData>,
    private fb: FormBuilder,
    private cd: ChangeDetectorRef,
    private connectionsQuery: ConnectionsQuery
  ) {}

  ngOnInit() {
    // this.isClickhouseSSL =
    //   this.dataItem.connection.options.clickhouse?.isSSL === true
    //     ? true
    //     : false;

    this.isPostgresSSL =
      this.dataItem.connection.options.postgres?.isSSL === true ? true : false;

    this.isMotherduckAttachModeSingle =
      this.dataItem.connection.options.motherduck?.attachModeSingle === true
        ? true
        : false;

    this.isMotherduckAccessModeReadOnly =
      this.dataItem.connection.options.motherduck?.accessModeReadOnly === true
        ? true
        : false;

    this.editBigqueryForm = this.fb.group({
      serviceAccountCredentials: this.fb.control<string>(
        this.dataItem.connection.options.bigquery?.serviceAccountCredentials,
        [Validators.required]
      ),
      bigqueryQuerySizeLimitGb: this.fb.control<string | number>(
        this.dataItem.connection.options.bigquery?.bigqueryQuerySizeLimitGb,
        [ValidationService.integerOrEmptyValidator, Validators.required]
      )
    });

    // this.editClickhouseForm = this.fb.group({
    //   host: [
    //     this.dataItem.connection.options.clickhouse?.host,
    //     [Validators.required]
    //   ],
    //   port: [
    //     this.dataItem.connection.options.clickhouse?.port,
    //     [ValidationService.integerOrEmptyValidator, Validators.required]
    //   ],
    //   username: [
    //     this.dataItem.connection.options.clickhouse?.username,
    //     [Validators.required]
    //   ],
    //   password: [
    //     this.dataItem.connection.options.clickhouse?.password,
    //     [Validators.required]
    //   ]
    // });

    this.editMotherduckForm = this.fb.group({
      motherduckToken: [
        this.dataItem.connection.options.motherduck?.motherduckToken,
        [Validators.required]
      ],
      database: [
        this.dataItem.connection.options.motherduck?.database,
        [ValidationService.motherduckDatabaseWrongChars]
      ]
    });

    this.editPostgresForm = this.fb.group({
      host: [
        this.dataItem.connection.options.postgres?.host,
        [Validators.required]
      ],
      internalHost: [
        this.dataItem.connection.options.postgres?.internalHost,
        []
      ],
      port: this.fb.control<string | number>(
        this.dataItem.connection.options.postgres?.port,
        [ValidationService.integerOrEmptyValidator, Validators.required]
      ),
      internalPort: this.fb.control<string | number>(
        this.dataItem.connection.options.postgres?.internalPort,
        [ValidationService.integerOrEmptyValidator]
      ),
      database: [
        this.dataItem.connection.options.postgres?.database,
        [Validators.required]
      ],
      username: [
        this.dataItem.connection.options.postgres?.username,
        [Validators.required]
      ],
      password: [
        this.dataItem.connection.options.postgres?.password,
        [Validators.required]
      ]
    });

    this.editMysqlForm = this.fb.group({
      host: [
        this.dataItem.connection.options.mysql?.host,
        [Validators.required]
      ],
      internalHost: [this.dataItem.connection.options.mysql?.internalHost, []],
      port: this.fb.control<string | number>(
        this.dataItem.connection.options.mysql?.port,
        [ValidationService.integerOrEmptyValidator, Validators.required]
      ),
      internalPort: this.fb.control<string | number>(
        this.dataItem.connection.options.mysql?.internalPort,
        [ValidationService.integerOrEmptyValidator]
      ),
      database: [
        this.dataItem.connection.options.mysql?.database,
        [Validators.required]
      ],
      user: [
        this.dataItem.connection.options.mysql?.user,
        [Validators.required]
      ],
      password: [
        this.dataItem.connection.options.mysql?.password,
        [Validators.required]
      ]
    });

    this.editTrinoForm = this.fb.group({
      server: [
        this.dataItem.connection.options.trino?.server,
        [Validators.required]
      ],
      internalServer: [
        this.dataItem.connection.options.trino?.internalServer,
        []
      ],
      catalog: [this.dataItem.connection.options.trino?.catalog, []],
      schema: [this.dataItem.connection.options.trino?.schema, []],
      user: [
        this.dataItem.connection.options.trino?.user,
        [Validators.required]
      ],
      password: [this.dataItem.connection.options.trino?.password, []]
    });

    this.editPrestoForm = this.fb.group({
      server: [
        this.dataItem.connection.options.presto?.server,
        [Validators.required]
      ],
      internalServer: [
        this.dataItem.connection.options.presto?.internalServer,
        []
      ],
      port: this.fb.control<string | number>(
        this.dataItem.connection.options.presto?.port,
        [ValidationService.integerOrEmptyValidator, Validators.required]
      ),
      internalPort: this.fb.control<string | number>(
        this.dataItem.connection.options.presto?.internalPort,
        [ValidationService.integerOrEmptyValidator]
      ),
      catalog: [this.dataItem.connection.options.presto?.catalog, []],
      schema: [this.dataItem.connection.options.presto?.schema, []],
      user: [
        this.dataItem.connection.options.presto?.user,
        [Validators.required]
      ],
      password: [this.dataItem.connection.options.presto?.password, []]
    });

    this.editSnowflakeForm = this.fb.group({
      account: [
        this.dataItem.connection.options.snowflake?.account,
        [Validators.required]
      ],
      warehouse: [
        this.dataItem.connection.options.snowflake?.warehouse,
        [Validators.required]
      ],
      database: [this.dataItem.connection.options.snowflake?.database, []],
      username: [
        this.dataItem.connection.options.snowflake?.username,
        [Validators.required]
      ],
      password: [
        this.dataItem.connection.options.snowflake?.password,
        [Validators.required]
      ]
    });

    let databricksAuthType: DatabricksAuthType =
      this.dataItem.connection.options.databricks?.authType ?? 'OAuthM2M';
    let isDatabricksM2M = databricksAuthType === 'OAuthM2M';

    this.editDatabricksForm = this.fb.group({
      authType: [databricksAuthType, [Validators.required]],
      host: [
        this.dataItem.connection.options.databricks?.host,
        [Validators.required]
      ],
      internalHost: [
        this.dataItem.connection.options.databricks?.internalHost,
        []
      ],
      path: [
        this.dataItem.connection.options.databricks?.path,
        [Validators.required]
      ],
      token: [
        this.dataItem.connection.options.databricks?.token,
        isDatabricksM2M ? [] : [Validators.required]
      ],
      oauthClientId: [
        this.dataItem.connection.options.databricks?.oauthClientId,
        isDatabricksM2M ? [Validators.required] : []
      ],
      oauthClientSecret: [
        this.dataItem.connection.options.databricks?.oauthClientSecret,
        isDatabricksM2M ? [Validators.required] : []
      ],
      defaultCatalog: [
        this.dataItem.connection.options.databricks?.defaultCatalog,
        []
      ],
      defaultSchema: [
        this.dataItem.connection.options.databricks?.defaultSchema,
        []
      ]
    });

    this.editDatabricksForm
      .get('authType')
      .valueChanges.subscribe((authType: DatabricksAuthType) => {
        if (authType === 'OAuthM2M') {
          this.editDatabricksForm
            .get('oauthClientId')
            .setValidators([Validators.required]);
          this.editDatabricksForm
            .get('oauthClientSecret')
            .setValidators([Validators.required]);
          this.editDatabricksForm.get('token').clearValidators();
          this.editDatabricksForm.get('token').reset();
        } else {
          this.editDatabricksForm
            .get('token')
            .setValidators([Validators.required]);
          this.editDatabricksForm.get('oauthClientId').clearValidators();
          this.editDatabricksForm.get('oauthClientSecret').clearValidators();
          this.editDatabricksForm.get('oauthClientId').reset();
          this.editDatabricksForm.get('oauthClientSecret').reset();
        }
        this.editDatabricksForm.get('token').updateValueAndValidity();
        this.editDatabricksForm.get('oauthClientId').updateValueAndValidity();
        this.editDatabricksForm
          .get('oauthClientSecret')
          .updateValueAndValidity();
      });

    this.editApiForm = this.fb.group({
      baseUrl: [
        this.dataItem.connection.options.storeApi?.baseUrl,
        [Validators.required]
      ],
      headers: this.fb.array(
        isUndefined(this.dataItem.connection.options.storeApi?.headers)
          ? []
          : this.dataItem.connection.options.storeApi?.headers.map(header => {
              let headerGroup: FormGroup<KeyValueFormControls> = this.fb.group({
                key: this.fb.control<string>(header.key),
                value: this.fb.control<string>(header.value ?? '')
              });

              return headerGroup;
            })
      )
    });

    this.editGoogleApiForm = this.fb.group({
      serviceAccountCredentials: this.fb.control<string>(
        this.dataItem.connection.options.storeGoogleApi
          ?.serviceAccountCredentials,
        [Validators.required]
      ),
      baseUrl: [
        this.dataItem.connection.options.storeGoogleApi?.baseUrl,
        [Validators.required]
      ],
      headers: this.fb.array(
        isUndefined(this.dataItem.connection.options.storeGoogleApi?.headers)
          ? []
          : this.dataItem.connection.options.storeGoogleApi?.headers.map(
              header => {
                let headerGroup: FormGroup<KeyValueFormControls> =
                  this.fb.group({
                    key: this.fb.control<string>(header.key),
                    value: this.fb.control<string>(header.value ?? '')
                  });

                return headerGroup;
              }
            )
      ),
      scopes: this.fb.array(
        isUndefined(
          this.dataItem.connection.options.storeGoogleApi?.googleAuthScopes
        )
          ? []
          : this.dataItem.connection.options.storeGoogleApi?.googleAuthScopes.map(
              scope => {
                let scopeGroup: FormGroup<ScopeFormControls> = this.fb.group({
                  value: this.fb.control<string>(scope)
                });

                return scopeGroup;
              }
            )
      )
    });

    setTimeout(() => {
      (document.activeElement as HTMLElement).blur();
    }, 0);
  }

  // scopes

  getScopes(): FormArray<FormGroup<ScopeFormControls>> {
    let scopes: FormArray<FormGroup<ScopeFormControls>> =
      this.editGoogleApiForm.controls['scopes'];

    return scopes;
  }

  addScope() {
    let scopeGroup: FormGroup<ScopeFormControls> = this.fb.group({
      value: this.fb.control<string>('')
    });
    this.getScopes().push(scopeGroup);
  }

  removeScope(index: number) {
    this.getScopes().removeAt(index);
  }

  // googleApi

  googleApiGetHeaders(): FormArray<FormGroup<KeyValueFormControls>> {
    let headers: FormArray<FormGroup<KeyValueFormControls>> =
      this.editGoogleApiForm.controls['headers'];

    return headers;
  }

  googleApiAddHeader() {
    let headerGroup: FormGroup<KeyValueFormControls> = this.fb.group({
      key: this.fb.control<string>(''),
      value: this.fb.control<string>('')
    });
    this.googleApiGetHeaders().push(headerGroup);
  }

  googleApiRemoveHeader(index: number) {
    this.googleApiGetHeaders().removeAt(index);
  }

  // api

  apiGetHeaders(): FormArray<FormGroup<KeyValueFormControls>> {
    let headers: FormArray<FormGroup<KeyValueFormControls>> =
      this.editApiForm.controls['headers'];

    return headers;
  }

  apiAddHeader() {
    let headerGroup: FormGroup<KeyValueFormControls> = this.fb.group({
      key: this.fb.control<string>(''),
      value: this.fb.control<string>('')
    });
    this.apiGetHeaders().push(headerGroup);
  }

  apiRemoveHeader(index: number) {
    this.apiGetHeaders().removeAt(index);
  }

  // toggleClickhouseSSL() {
  //   this.isClickhouseSSL = !this.isClickhouseSSL;
  // }

  togglePostgresSSL() {
    this.isPostgresSSL = !this.isPostgresSSL;
  }

  toggleMotherduckAttachModeSingle() {
    this.isMotherduckAttachModeSingle = !this.isMotherduckAttachModeSingle;
  }

  toggleMotherduckAccessModeReadOnly() {
    this.isMotherduckAccessModeReadOnly = !this.isMotherduckAccessModeReadOnly;
  }

  isPostgresInternalPairInvalid() {
    let host = this.editPostgresForm?.value?.internalHost;
    let port = this.editPostgresForm?.value?.internalPort;
    let hostSet = isDefined(host) && host !== '';
    let portSet = isDefined(port) && port !== '';
    return (hostSet && !portSet) || (!hostSet && portSet);
  }

  isMysqlInternalPairInvalid() {
    let host = this.editMysqlForm?.value?.internalHost;
    let port = this.editMysqlForm?.value?.internalPort;
    let hostSet = isDefined(host) && host !== '';
    let portSet = isDefined(port) && port !== '';
    return (hostSet && !portSet) || (!hostSet && portSet);
  }

  isPrestoInternalPairInvalid() {
    let server = this.editPrestoForm?.value?.internalServer;
    let port = this.editPrestoForm?.value?.internalPort;
    let serverSet = isDefined(server) && server !== '';
    let portSet = isDefined(port) && port !== '';
    return (serverSet && !portSet) || (!serverSet && portSet);
  }

  isCurrentInternalPairInvalid() {
    let cType = this.dataItem.connection.type;

    if (cType === 'PostgreSQL') {
      return this.isPostgresInternalPairInvalid();
    }
    if (cType === 'MySQL') {
      return this.isMysqlInternalPairInvalid();
    }
    if (cType === 'Presto') {
      return this.isPrestoInternalPairInvalid();
    }
    return false;
  }

  isInternalFieldsComplete() {
    let cType = this.dataItem.connection.type;

    if (cType === 'PostgreSQL') {
      let host = this.editPostgresForm?.value?.internalHost;
      let port = this.editPostgresForm?.value?.internalPort;
      return isDefined(host) && host !== '' && isDefined(port) && port !== '';
    }
    if (cType === 'MySQL') {
      let host = this.editMysqlForm?.value?.internalHost;
      let port = this.editMysqlForm?.value?.internalPort;
      return isDefined(host) && host !== '' && isDefined(port) && port !== '';
    }
    if (cType === 'Presto') {
      let server = this.editPrestoForm?.value?.internalServer;
      let port = this.editPrestoForm?.value?.internalPort;
      return (
        isDefined(server) && server !== '' && isDefined(port) && port !== ''
      );
    }
    if (cType === 'Trino') {
      let server = this.editTrinoForm?.value?.internalServer;
      return isDefined(server) && server !== '';
    }
    if (cType === 'Databricks') {
      let host = this.editDatabricksForm?.value?.internalHost;
      return isDefined(host) && host !== '';
    }
    return false;
  }

  getInternalPairErrorMessage() {
    let cType = this.dataItem.connection.type;

    if (cType === 'Presto') {
      return 'Set both Internal Server and Internal Port, or neither';
    }
    return 'Set both Internal Host and Internal Port, or neither';
  }

  prepareOptions() {
    this.editBigqueryForm.markAllAsTouched();
    // this.editClickhouseForm.markAllAsTouched();
    this.editDatabricksForm.markAllAsTouched();
    this.editMotherduckForm.markAllAsTouched();
    this.editPostgresForm.markAllAsTouched();
    this.editMysqlForm.markAllAsTouched();
    this.editTrinoForm.markAllAsTouched();
    this.editPrestoForm.markAllAsTouched();
    this.editSnowflakeForm.markAllAsTouched();
    this.editApiForm.markAllAsTouched();
    this.editGoogleApiForm.markAllAsTouched();

    let cType: ConnectionType = this.dataItem.connection.type;

    if (
      (cType === 'BigQuery' && !this.editBigqueryForm.valid) ||
      // (cType === 'ClickHouse' &&
      //   !this.editClickhouseForm.valid) ||
      (cType === 'MotherDuck' && !this.editMotherduckForm.valid) ||
      (cType === 'PostgreSQL' && !this.editPostgresForm.valid) ||
      (cType === 'MySQL' && !this.editMysqlForm.valid) ||
      (cType === 'Trino' && !this.editTrinoForm.valid) ||
      (cType === 'Presto' && !this.editPrestoForm.valid) ||
      (cType === 'SnowFlake' && !this.editSnowflakeForm.valid) ||
      (cType === 'Databricks' && !this.editDatabricksForm.valid) ||
      (cType === 'Api' && !this.editApiForm.valid) ||
      (cType === 'GoogleApi' && !this.editGoogleApiForm.valid)
    ) {
      return;
    }

    let postgresInternalPairInvalid = this.isPostgresInternalPairInvalid();
    let mysqlInternalPairInvalid = this.isMysqlInternalPairInvalid();
    let prestoInternalPairInvalid = this.isPrestoInternalPairInvalid();

    if (
      (cType === 'PostgreSQL' && postgresInternalPairInvalid) ||
      (cType === 'MySQL' && mysqlInternalPairInvalid) ||
      (cType === 'Presto' && prestoInternalPairInvalid)
    ) {
      return;
    }

    let bigqueryCredentials = isDefined(
      this.editBigqueryForm.value.serviceAccountCredentials
    )
      ? JSON.parse(this.editBigqueryForm.value.serviceAccountCredentials)
      : undefined;

    let googleApiCredentials = isDefined(
      this.editGoogleApiForm.value.serviceAccountCredentials
    )
      ? JSON.parse(this.editGoogleApiForm.value.serviceAccountCredentials)
      : undefined;

    let options: ConnectionOptions = {
      bigquery:
        cType === 'BigQuery'
          ? {
              googleCloudProject: undefined,
              googleCloudClientEmail: undefined,
              serviceAccountCredentials: bigqueryCredentials,
              bigqueryQuerySizeLimitGb: isDefined(
                this.editBigqueryForm.value.bigqueryQuerySizeLimitGb
              )
                ? Number(this.editBigqueryForm.value.bigqueryQuerySizeLimitGb)
                : undefined
            }
          : undefined,
      // clickhouse:
      //   cType === 'ClickHouse'
      //     ? {
      //         host: this.editClickhouseForm.value.host,
      //         port: isDefined(this.editClickhouseForm.value.port)
      //           ? Number(this.editClickhouseForm.value.port)
      //           : undefined,
      //         username: this.editClickhouseForm.value.username,
      //         password: this.editClickhouseForm.value.password,
      //         isSSL: this.isClickhouseSSL
      //       }
      //     : undefined,
      motherduck:
        cType === 'MotherDuck'
          ? {
              motherduckToken: this.editMotherduckForm.value.motherduckToken,
              database: this.editMotherduckForm.value.database,
              attachModeSingle:
                this.isMotherduckAttachModeSingle &&
                this.editMotherduckForm.controls['database'].value?.length > 0,
              accessModeReadOnly: this.isMotherduckAccessModeReadOnly
            }
          : undefined,
      postgres:
        cType === 'PostgreSQL'
          ? {
              host: this.editPostgresForm.value.host,
              internalHost:
                this.editPostgresForm.value.internalHost || undefined,
              port: isDefined(this.editPostgresForm.value.port)
                ? Number(this.editPostgresForm.value.port)
                : undefined,
              internalPort:
                isDefined(this.editPostgresForm.value.internalPort) &&
                this.editPostgresForm.value.internalPort !== ''
                  ? Number(this.editPostgresForm.value.internalPort)
                  : undefined,
              database: this.editPostgresForm.value.database,
              username: this.editPostgresForm.value.username,
              password: this.editPostgresForm.value.password,
              isSSL: this.isPostgresSSL
            }
          : undefined,
      mysql:
        cType === 'MySQL'
          ? {
              host: this.editMysqlForm.value.host,
              internalHost: this.editMysqlForm.value.internalHost || undefined,
              port: isDefined(this.editMysqlForm.value.port)
                ? Number(this.editMysqlForm.value.port)
                : undefined,
              internalPort:
                isDefined(this.editMysqlForm.value.internalPort) &&
                this.editMysqlForm.value.internalPort !== ''
                  ? Number(this.editMysqlForm.value.internalPort)
                  : undefined,
              database: this.editMysqlForm.value.database,
              user: this.editMysqlForm.value.user,
              password: this.editMysqlForm.value.password
            }
          : undefined,
      trino:
        cType === 'Trino'
          ? {
              server: this.editTrinoForm.value.server,
              internalServer:
                this.editTrinoForm.value.internalServer || undefined,
              catalog: this.editTrinoForm.value.catalog,
              schema: this.editTrinoForm.value.schema,
              user: this.editTrinoForm.value.user,
              password: this.editTrinoForm.value.password
            }
          : undefined,
      presto:
        cType === 'Presto'
          ? {
              server: this.editPrestoForm.value.server,
              internalServer:
                this.editPrestoForm.value.internalServer || undefined,
              port: isDefined(this.editPrestoForm.value.port)
                ? Number(this.editPrestoForm.value.port)
                : undefined,
              internalPort:
                isDefined(this.editPrestoForm.value.internalPort) &&
                this.editPrestoForm.value.internalPort !== ''
                  ? Number(this.editPrestoForm.value.internalPort)
                  : undefined,
              catalog: this.editPrestoForm.value.catalog,
              schema: this.editPrestoForm.value.schema,
              user: this.editPrestoForm.value.user,
              password: this.editPrestoForm.value.password
            }
          : undefined,
      snowflake:
        cType === 'SnowFlake'
          ? {
              account: this.editSnowflakeForm.value.account,
              warehouse: this.editSnowflakeForm.value.warehouse,
              database: this.editSnowflakeForm.value.database,
              username: this.editSnowflakeForm.value.username,
              password: this.editSnowflakeForm.value.password
            }
          : undefined,
      databricks:
        cType === 'Databricks'
          ? {
              authType: this.editDatabricksForm.value.authType,
              host: this.editDatabricksForm.value.host,
              internalHost:
                this.editDatabricksForm.value.internalHost || undefined,
              path: this.editDatabricksForm.value.path,
              token: this.editDatabricksForm.value.token,
              oauthClientId: this.editDatabricksForm.value.oauthClientId,
              oauthClientSecret:
                this.editDatabricksForm.value.oauthClientSecret,
              defaultCatalog: this.editDatabricksForm.value.defaultCatalog,
              defaultSchema: this.editDatabricksForm.value.defaultSchema
            }
          : undefined,
      storeApi:
        cType === 'Api'
          ? {
              baseUrl: this.editApiForm.value.baseUrl,
              headers: this.editApiForm.value.headers.map(header => ({
                key: header.key,
                value: header.value
              }))
            }
          : undefined,
      storeGoogleApi:
        cType === 'GoogleApi'
          ? {
              googleAccessToken: undefined,
              googleAccessTokenExpiryDate: undefined,
              googleCloudProject: undefined,
              googleCloudClientEmail: undefined,
              serviceAccountCredentials: googleApiCredentials,
              baseUrl: this.editGoogleApiForm.value.baseUrl,
              headers: this.editGoogleApiForm.value.headers.map(header => ({
                key: header.key,
                value: header.value
              })),
              googleAuthScopes: this.editGoogleApiForm.value.scopes.map(
                x => x.value
              )
            }
          : undefined
    };

    return options;
  }

  testConnection() {
    this.testConnectionResult = undefined;

    let options = this.prepareOptions();

    if (isUndefined(options)) {
      return;
    }

    if (isDefined(options.postgres)) {
      options.postgres.internalHost = undefined;
      options.postgres.internalPort = undefined;
    }
    if (isDefined(options.mysql)) {
      options.mysql.internalHost = undefined;
      options.mysql.internalPort = undefined;
    }
    if (isDefined(options.databricks)) {
      options.databricks.internalHost = undefined;
    }
    if (isDefined(options.trino)) {
      options.trino.internalServer = undefined;
    }
    if (isDefined(options.presto)) {
      options.presto.internalServer = undefined;
      options.presto.internalPort = undefined;
    }

    let payload: ToBackendTestConnectionRequest['input'] = {
      projectId: this.dataItem.connection.projectId,
      envId: this.dataItem.connection.envId,
      connectionId: this.dataItem.connection.connectionId,
      type: this.dataItem.connection.type,
      options: options,
      storeMethod: undefined
    };

    let apiService: ApiService = this.ref.data.apiService;

    apiService
      .req({
        route: 'api/ToBackendTestConnection',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendTestConnectionOutput = resp.output;

          this.testConnectionResult = output.testConnectionResult;
          this.cd.detectChanges();
        }),
        take(1),
        this.spinnerService.appTrack()
      )
      .subscribe();
  }

  testInternalHost() {
    this.testInternalHostResult = undefined;

    let options = this.prepareOptions();

    if (isUndefined(options)) {
      return;
    }

    let payload: ToBackendTestConnectionRequest['input'] = {
      projectId: this.dataItem.connection.projectId,
      envId: this.dataItem.connection.envId,
      connectionId: this.dataItem.connection.connectionId,
      type: this.dataItem.connection.type,
      options: options,
      storeMethod: undefined
    };

    let apiService: ApiService = this.ref.data.apiService;

    apiService
      .req({
        route: 'api/ToBackendTestConnection',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendTestConnectionOutput = resp.output;

          this.testInternalHostResult = output.testConnectionResult;
          this.cd.detectChanges();
        }),
        take(1),
        this.spinnerService.appTrack()
      )
      .subscribe();
  }

  save() {
    this.isInternalPairErrorShown = this.isCurrentInternalPairInvalid();

    let options = this.prepareOptions();

    if (isUndefined(options)) {
      return;
    }

    this.ref.close();

    let payload: ToBackendEditConnectionRequest['input'] = {
      projectId: this.dataItem.connection.projectId,
      envId: this.dataItem.connection.envId,
      connectionId: this.dataItem.connection.connectionId,
      options: options
    };

    let apiService: ApiService = this.dataItem.apiService;

    apiService
      .req({
        route: 'api/ToBackendEditConnection',
        payload: payload
      })
      .pipe(
        tap(resp => {
          if (resp.type !== 'Success') {
            return;
          }

          let output: ToBackendEditConnectionOutput = resp.output;

          let newConnection = output.connection;

          let connections = this.connectionsQuery.getValue().connections;

          let newSortedConnections = [
            newConnection,
            ...connections.filter(
              x =>
                x.projectId !== newConnection.projectId ||
                x.connectionId !== newConnection.connectionId ||
                x.envId !== newConnection.envId
            )
          ].sort((a, b) =>
            a.connectionId > b.connectionId
              ? 1
              : b.connectionId > a.connectionId
                ? -1
                : 0
          );

          this.connectionsQuery.update({
            connections: newSortedConnections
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
