import { DOCUMENT } from '@angular/common';
import { Injectable, inject, TemplateRef, type Type } from '@angular/core';
import {
  type DialogConfig,
  type DialogRef,
  DialogService
} from '@ngneat/dialog';
import { PopupDismissalService } from './popup-dismissal.service';

@Injectable()
export class DismissibleDialogService extends DialogService {
  private readonly hostDocument = inject(DOCUMENT);
  private readonly dismissal = inject(PopupDismissalService);

  override open: DialogService['open'] = (
    target: TemplateRef<unknown> | Type<unknown>,
    config?: Partial<DialogConfig>
  ): DialogRef => {
    let trigger: Element = this.hostDocument.activeElement;

    let options: Partial<DialogConfig> = {
      ...config,
      closeButton: false,
      // Route dismissal through the shared stack, including backdrop clicks.
      enableClose: false
    };

    let dialog: DialogRef =
      target instanceof TemplateRef
        ? super.open(target, options)
        : super.open(target, options);

    if (dialog) {
      this.dismissal.opened({
        popup: dialog,
        close: () => dialog.close(),
        trigger: trigger
      });

      dialog.backdropClick$.subscribe(() =>
        this.dismissal.dismiss({ popup: dialog })
      );

      dialog.afterClosed$.subscribe(() =>
        this.dismissal.closed({ popup: dialog })
      );
    }

    return dialog;
  };
}
