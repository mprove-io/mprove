import { Body, Controller, Logger, Post, Req } from '@nestjs/common';
import type { ToDiskPreviewMergeResponse } from '#common/types/disk/routes/repos/preview-merge/preview-merge-response';
import { handleHttpRequest } from '#disk/functions/top/handle-http-request/handle-http-request';
import { PreviewMergeService } from './preview-merge.service';

@Controller()
export class PreviewMergeController {
  constructor(
    private previewMergeService: PreviewMergeService,
    private logger: Logger
  ) {}

  @Post('previewMerge')
  async previewMerge(
    @Req() request: { method: string },
    @Body() body: unknown
  ): Promise<ToDiskPreviewMergeResponse> {
    let response: ToDiskPreviewMergeResponse = await handleHttpRequest({
      operation: 'previewMerge',
      body: body,
      method: request.method,
      process: input => this.previewMergeService.process(input),
      logger: this.logger
    });

    return response;
  }
}
