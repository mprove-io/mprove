import { Body, Controller, Logger, Post, Req } from '@nestjs/common';
import type { ToDiskCommitMergeResponse } from '#common/types/disk/routes/repos/commit-merge/commit-merge-response';
import { handleHttpRequest } from '#disk/functions/top/handle-http-request/handle-http-request';
import { CommitMergeService } from './commit-merge.service';

@Controller()
export class CommitMergeController {
  constructor(
    private commitMergeService: CommitMergeService,
    private logger: Logger
  ) {}

  @Post('commitMerge')
  async commitMerge(
    @Req() request: { method: string },
    @Body() body: unknown
  ): Promise<ToDiskCommitMergeResponse> {
    let response: ToDiskCommitMergeResponse = await handleHttpRequest({
      operation: 'commitMerge',
      body: body,
      method: request.method,
      process: input => this.commitMergeService.process(input),
      logger: this.logger
    });

    return response;
  }
}
