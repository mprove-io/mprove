import {
  afterRenderEffect,
  ChangeDetectorRef,
  Component,
  type ElementRef,
  type OnInit,
  signal,
  viewChild
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { tap } from 'rxjs/operators';
import { PROJECT_CONNECTIONS_PAGE_TITLE } from '#common/constants/page-titles';
import { isUndefined } from '#common/functions/is-undefined/is-undefined';
import type { ProjectConnection } from '#common/types/backend/parts/project-connection';
import { ConnectionsQuery } from '#front/app/queries/connections.query';
import { MemberQuery } from '#front/app/queries/member.query';
import { NavQuery } from '#front/app/queries/nav.query';
import { UserQuery } from '#front/app/queries/user.query';
import { ApiService } from '#front/app/services/api.service';
import { MyDialogService } from '#front/app/services/my-dialog.service';

@Component({
  standalone: false,
  selector: 'm-project-connections',
  templateUrl: './project-connections.component.html'
})
export class ProjectConnectionsComponent implements OnInit {
  // typeClickHouse = 'ClickHouse';

  pageTitle = PROJECT_CONNECTIONS_PAGE_TITLE;

  readonly headerHeight = signal(0);

  private readonly connectionsHeader =
    viewChild<ElementRef<HTMLTableSectionElement>>('connectionsHeader');

  // connectionTypeClickhouse = 'ClickHouse';

  projectId: string;
  projectId$ = this.navQuery.projectId$.pipe(
    tap(x => {
      this.projectId = x;
      this.cd.detectChanges();
    })
  );

  isAdmin: boolean;
  isAdmin$ = this.memberQuery.isAdmin$.pipe(
    tap(x => {
      this.isAdmin = x;
      this.cd.detectChanges();
    })
  );

  connections: ProjectConnection[] = [];
  connections$ = this.connectionsQuery.connections$.pipe(
    tap(x => {
      this.connections = x;
      this.cd.detectChanges();
    })
  );

  constructor(
    private connectionsQuery: ConnectionsQuery,
    private memberQuery: MemberQuery,
    private navQuery: NavQuery,
    private userQuery: UserQuery,
    private apiService: ApiService,
    private myDialogService: MyDialogService,
    private cd: ChangeDetectorRef,
    private title: Title
  ) {
    afterRenderEffect(onCleanup => {
      let headerRef: ElementRef<HTMLTableSectionElement> =
        this.connectionsHeader();

      if (isUndefined(headerRef)) {
        return;
      }

      let header: HTMLTableSectionElement = headerRef.nativeElement;

      let observer: ResizeObserver = new ResizeObserver(() => {
        this.headerHeight.set(header.getBoundingClientRect().height);
      });

      observer.observe(header, { box: 'border-box' });

      onCleanup(() => observer.disconnect());
    });
  }

  ngOnInit() {
    this.title.setTitle(this.pageTitle);
  }

  addConnection() {
    this.myDialogService.showAddConnection({
      apiService: this.apiService,
      projectId: this.projectId
    });
  }

  deleteConnection(connection: ProjectConnection) {
    this.myDialogService.showDeleteConnection({
      apiService: this.apiService,
      projectId: connection.projectId,
      envId: connection.envId,
      connectionId: connection.connectionId
    });
  }

  editConnection(connection: ProjectConnection) {
    this.myDialogService.showEditConnection({
      apiService: this.apiService,
      connection: connection
    });
  }
}
