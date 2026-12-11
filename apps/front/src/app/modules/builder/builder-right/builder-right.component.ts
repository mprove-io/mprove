import { ChangeDetectorRef, Component, Input } from '@angular/core';
import type { Todo } from '@opencode-ai/sdk/v2';
import type { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import type { BuilderRight } from '#common/types/front/builder/builder-right';
import {
  SessionQuery,
  type SessionState
} from '#front/app/queries/session.query';
import { SessionBundleQuery } from '#front/app/queries/session-bundle.query';
import { UiQuery } from '#front/app/queries/ui.query';
import type { SessionInfoSnapshot } from './session-info/session-info.component';

@Component({
  standalone: false,
  selector: 'm-builder-right',
  templateUrl: './builder-right.component.html'
})
export class BuilderRightComponent {
  @Input() fileSessionInfo: SessionInfoSnapshot;

  session$: Observable<SessionState> = this.sessionQuery.select();

  todos$: Observable<Todo[]> = this.sessionBundleQuery.todos$;

  builderRight: BuilderRight = 'Validation';
  builderRight$ = this.uiQuery.builderRight$.pipe(
    tap(x => {
      this.builderRight = x;
      this.cd.detectChanges();
    })
  );

  secondFileNodeId: string;
  secondFileNodeId$ = this.uiQuery.secondFileNodeId$.pipe(
    tap(x => {
      this.secondFileNodeId = x;
      this.cd.detectChanges();
    })
  );

  showEvents = false;
  showEvents$ = this.uiQuery.sessionShowEvents$.pipe(
    tap(x => {
      this.showEvents = x;
      this.cd.detectChanges();
    })
  );

  constructor(
    private uiQuery: UiQuery,
    private sessionQuery: SessionQuery,
    private sessionBundleQuery: SessionBundleQuery,
    private cd: ChangeDetectorRef
  ) {}
}
