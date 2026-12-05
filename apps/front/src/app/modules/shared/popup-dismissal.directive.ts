import { FocusMonitor } from '@angular/cdk/a11y';
import { CdkMenu, CdkMenuTrigger } from '@angular/cdk/menu';
import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PopupDismissalService } from '#front/app/services/popup-dismissal.service';

@Directive({
  selector:
    '[cdkConnectedOverlay][mPopupDismissal], [cdkMenuTriggerFor][mPopupDismissal]'
})
export class PopupDismissalDirective {
  constructor() {
    let dismissal: PopupDismissalService = inject(PopupDismissalService);

    let destroyRef: DestroyRef = inject(DestroyRef);

    let focusMonitor: FocusMonitor = inject(FocusMonitor);

    let element: HTMLElement =
      inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

    let overlay: CdkConnectedOverlay = inject(CdkConnectedOverlay, {
      self: true,
      optional: true
    });

    let menuTrigger: CdkMenuTrigger = inject(CdkMenuTrigger, {
      self: true,
      optional: true
    });

    let parentMenu: HTMLElement = menuTrigger
      ? element.closest('[role="menu"]')
      : undefined;

    destroyRef.onDestroy(() => dismissal.closed({ popup: this }));

    overlay?.attach.pipe(takeUntilDestroyed()).subscribe(() => {
      let origin: HTMLElement =
        overlay.origin instanceof CdkOverlayOrigin
          ? overlay.origin.elementRef.nativeElement
          : undefined;

      let trigger: HTMLElement = origin?.matches('button')
        ? origin
        : origin?.querySelector('button');

      dismissal.opened({
        popup: this,
        close: () => overlay.overlayRef.detach(),
        trigger: trigger
      });
    });

    overlay?.detach
      .pipe(takeUntilDestroyed())
      .subscribe(() => dismissal.closed({ popup: this }));

    menuTrigger?.opened.pipe(takeUntilDestroyed()).subscribe(() =>
      dismissal.opened({
        popup: this,
        trigger: parentMenu ? undefined : element,
        close: () => {
          let menu: ReturnType<CdkMenuTrigger['getMenu']> =
            menuTrigger.getMenu();

          if (menu instanceof CdkMenu) {
            if (parentMenu) {
              parentMenu.tabIndex = -1;

              // Keep the parent menu open without CDK focusing its first item.
              focusMonitor.focusVia(parentMenu, 'mouse', {
                preventScroll: true
              });
            }

            menu.menuStack.close(menu);
          }
        }
      })
    );

    menuTrigger?.closed.pipe(takeUntilDestroyed()).subscribe(() => {
      let menu: ReturnType<CdkMenuTrigger['getMenu']> = menuTrigger.getMenu();

      // Move focus before CDK detaches a focused submenu.
      if (
        parentMenu &&
        menu instanceof CdkMenu &&
        menu.nativeElement.contains(element.ownerDocument.activeElement)
      ) {
        focusMonitor.focusVia(element, 'mouse', { preventScroll: true });
      }

      dismissal.closed({ popup: this });
    });
  }
}
