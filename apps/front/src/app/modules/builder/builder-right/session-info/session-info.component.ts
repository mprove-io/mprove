import { Component, Input } from '@angular/core';
import type { Todo } from '@opencode-ai/sdk/v2';
import { interval, type Observable } from 'rxjs';
import {
  CODEX_PROVIDER_ID,
  PROVIDER_NAME_BY_ID
} from '#common/constants/providers';
import type { SessionApi } from '#common/types/backend/parts/session/session-api';
import { TimeService } from '#front/app/services/time.service';

export type SessionInfoSnapshot = {
  session: SessionApi;
  todos: Todo[];
};

@Component({
  standalone: false,
  selector: 'm-session-info',
  templateUrl: './session-info.component.html'
})
export class SessionInfoComponent {
  codexProviderId = CODEX_PROVIDER_ID;

  @Input() session: SessionApi;

  @Input() todos: Todo[] = [];

  usageDisplay = '-';

  interval$: Observable<number> = interval(1000);

  constructor(private timeService: TimeService) {}

  get lastActivityAgo(): string {
    let display: string = this.session?.lastActivityTs
      ? this.timeService.timeAgoFromNow(this.session.lastActivityTs)
      : '-';

    return display;
  }

  get providerDisplay(): string {
    let providerId = this.session?.providerId;

    let display = providerId
      ? PROVIDER_NAME_BY_ID[providerId] || providerId
      : '-';

    return display;
  }

  get modelDisplay(): string {
    let display = this.session?.modelId || '-';

    return display;
  }

  formatTimestamp(ts: number): string {
    if (!ts) return '-';
    let d = new Date(ts);
    let year = d.getFullYear();
    let month = String(d.getMonth() + 1).padStart(2, '0');
    let day = String(d.getDate()).padStart(2, '0');
    let hours = String(d.getHours()).padStart(2, '0');
    let minutes = String(d.getMinutes()).padStart(2, '0');
    let seconds = String(d.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }
}
