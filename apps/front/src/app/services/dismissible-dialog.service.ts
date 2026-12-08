import { DOCUMENT } from '@angular/common';
import { Injectable, inject, TemplateRef, type Type } from '@angular/core';
import {
  type DialogConfig,
  type DialogRef,
  DialogService
} from '@ngneat/dialog';
import { ErrorDialogComponent } from '../modules/special/error-dialog/error-dialog.component';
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

    let errorLayer: HTMLDialogElement =
      target === ErrorDialogComponent
        ? this.hostDocument.createElement('dialog')
        : undefined;

    if (errorLayer) {
      options.zIndexGetter = () => 10000;

      if (typeof errorLayer.showModal === 'function') {
        errorLayer.className = 'error-dialog-layer';
        errorLayer.setAttribute('aria-label', 'Error');
        errorLayer.addEventListener('cancel', event => event.preventDefault());
        options.container = errorLayer;
      } else {
        errorLayer = undefined;
      }
    }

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

      dialog.backdropClick$.subscribe(event =>
        this.dismissal.dismiss({ popup: dialog, backdropEvent: event })
      );

      dialog.afterClosed$.subscribe(() => {
        errorLayer?.remove();
        this.dismissal.closed({ popup: dialog });
      });

      if (errorLayer) {
        // A z-index cannot cover CDK popups that are already in the top layer.
        this.hostDocument.body.append(errorLayer);
        errorLayer.showModal();
      }
    }

    return dialog;
  };
}
