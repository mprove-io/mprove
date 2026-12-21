import { seconds } from '@nestjs/throttler';

import type { Ui } from '#common/types/backend/parts/ui/ui';
import { UTC } from './top';

export const APP_NAME_BACKEND = 'BACKEND';
export const APP_NAME_SCHEDULER = 'SCHEDULER';

export const CHANNEL_RPC_REPLY = 'rpc-reply';
export const CHANNEL_OPENCODE_STREAM_COMMAND = 'opencode-stream-command';
export const CHANNEL_OPENCODE_INTERACT_REPLY = 'opencode-interact-reply';
export const CHANNEL_OPENCODE_FETCH_REPLY = 'opencode-fetch-reply';
export const CHANNEL_AI_STREAM_COMMAND = 'ai-stream-command';
export const CHANNEL_AI_INTERACT_REPLY = 'ai-interact-reply';

export const KEY_SSE_TICKET = 'sse-ticket';
export const KEY_OPENCODE_STREAM_OWNER = 'opencode-stream-owner';
export const KEY_EDITOR_SESSION_LOCK = 'editor-session-lock';
export const KEY_AI_STREAM_OWNER = 'ai-stream-owner';

export const PASSWORD_EXPIRES_OFFSET = 86400000;

export const IDEMP_EXPIRE_SECONDS = 600;

export const SKIP_JWT = 'skipJwt';

export const THROTTLE_MULTIPLIER = 3;

export const THROTTLE_CUSTOM = {
  '1s': {
    limit: 5 * THROTTLE_MULTIPLIER
  },
  '5s': {
    limit: 10 * THROTTLE_MULTIPLIER
  },
  '60s': {
    limit: 60 * THROTTLE_MULTIPLIER
  },
  '600s': {
    limit: 5 * 60 * THROTTLE_MULTIPLIER,
    blockDuration: seconds(12 * 60 * 60) // 12h
  }
};

export const THROTTLE_TELEMETRY = {
  '1s': {
    limit: 10 * THROTTLE_MULTIPLIER
  },
  '5s': {
    limit: 20 * THROTTLE_MULTIPLIER
  },
  '60s': {
    limit: 99999 * THROTTLE_MULTIPLIER
  },
  '600s': {
    limit: 99999 * THROTTLE_MULTIPLIER
  }
};

export const BACKEND_E2E_RETRY_OPTIONS = {
  retries: 2,
  minTimeout: 1000,
  factor: 1,
  randomize: true,
  onRetry: (e: any, attempt: number) => {
    console.log(`Retry attempt ${attempt}:`, e.message);
  }
};

export const DEFAULT_QUERY_SIZE_LIMIT = 1;

export const UNK_ST_ID = 'unk';

export const DEFAULT_SRV_UI: Ui = {
  modelTreeLevels: 'FlatTime',
  timezone: UTC,
  timeSpec: 'days',
  timeRangeFraction: {
    brick: 'f`last 5 days`',
    parentBrick: 'f`last 5 days`',
    operator: 'Or',
    tsLastCompleteOption: 'CompleteWithCurrent',
    tsLastUnit: 'days',
    tsLastValue: 5,
    type: 'TsIsInLast'
  },
  projectModelLinks: [],
  projectChartLinks: [],
  projectDashboardLinks: [],
  builderFileStates: [],
  projectExplorerSessionLinks: [],
  projectReportLinks: [],
  chartsByModel: false,
  isSideMenu: true,
  isQueryInfoOpen: false,
  permissionsAutoAcceptSessionIds: [],
  newSessionPermissionsAutoAccept: true,
  newSessionExplorerModelExtraId: undefined,
  newSessionExplorerVariant: 'default',
  newSessionEditorModelExtraId: undefined,
  newSessionEditorVariant: 'default'
};
