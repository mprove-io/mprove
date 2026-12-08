import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject, NgZone } from '@angular/core';

type OpenPopup = {
  close: () => void;
  trigger?: Element;
};

@Injectable({ providedIn: 'root' })
export class PopupDismissalService {
  private readonly document = inject(DOCUMENT);
  private readonly zone = inject(NgZone);
  private readonly popups = new Map<object, OpenPopup>();
  private isEscapeHandled = false;
  private pointerDownTarget?: EventTarget;

  constructor() {
    let listeners = new AbortController();

    inject(DestroyRef).onDestroy(() => listeners.abort());

    this.zone.runOutsideAngular(() => {
      this.document.addEventListener(
        'pointerdown',
        event => {
          this.pointerDownTarget = event.target;
        },
        { capture: true, signal: listeners.signal }
      );

      // Some components listen on keyup. Consume both events for one dismissal.
      this.document.addEventListener(
        'keydown',
        event => {
          if (event.key !== 'Escape' || event.isComposing) {
            return;
          }

          let popup: OpenPopup = Array.from(this.popups.values()).at(-1);

          this.isEscapeHandled = event.repeat ? this.isEscapeHandled : !!popup;

          if (this.isEscapeHandled) {
            event.preventDefault();
            event.stopImmediatePropagation();

            if (!event.repeat) {
              this.zone.run(() => popup.close());
            }
          }
        },
        { capture: true, signal: listeners.signal }
      );

      this.document.addEventListener(
        'keyup',
        event => {
          if (event.key === 'Escape' && this.isEscapeHandled) {
            this.isEscapeHandled = false;
            event.preventDefault();
            event.stopImmediatePropagation();
          }
        },
        { capture: true, signal: listeners.signal }
      );
    });
  }

  opened(item: { popup: object; close: () => void; trigger?: Element }): void {
    let { popup, close, trigger } = item;

    this.popups.set(popup, { close: close, trigger: trigger });
  }

  dismiss(item: { popup: object; backdropEvent?: MouseEvent }): void {
    let { popup, backdropEvent } = item;

    // A drag that starts inside the dialog can produce a click on its backdrop.
    if (
      backdropEvent &&
      backdropEvent.detail > 0 &&
      backdropEvent.target !== this.pointerDownTarget
    ) {
      return;
    }

    if (Array.from(this.popups.keys()).at(-1) === popup) {
      this.popups.get(popup)?.close();
    }
  }

  closed(item: { popup: object }): void {
    let { popup } = item;

    let trigger: Element = this.popups.get(popup)?.trigger;

    this.popups.delete(popup);

    // Focus traps and native popovers can restore focus during teardown.
    if (trigger instanceof HTMLElement && trigger !== this.document.body) {
      queueMicrotask(() => trigger.blur());
    }
  }
}
