import { A11yModule } from '@angular/cdk/a11y';
import { type ConnectedPosition, OverlayModule } from '@angular/cdk/overlay';
import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  signal,
  type TemplateRef
} from '@angular/core';
import { PopupDismissalDirective } from '../popup-dismissal.directive';

export const verticalPositions: ConnectedPosition[] = [
  {
    originX: 'end',
    originY: 'bottom',
    overlayX: 'end',
    overlayY: 'top',
    offsetY: 8
  },
  {
    originX: 'end',
    originY: 'top',
    overlayX: 'end',
    overlayY: 'bottom',
    offsetY: -8
  }
];

const sidePositions: ConnectedPosition[] = [
  {
    originX: 'end',
    originY: 'top',
    overlayX: 'start',
    overlayY: 'top',
    offsetX: 8
  },
  {
    originX: 'start',
    originY: 'top',
    overlayX: 'end',
    overlayY: 'top',
    offsetX: -8
  }
];

@Component({
  selector: 'm-popup-panel',
  imports: [
    A11yModule,
    NgTemplateOutlet,
    OverlayModule,
    PopupDismissalDirective
  ],
  host: { class: 'contents' },
  templateUrl: './popup-panel.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PopupPanelComponent {
  readonly trigger = input.required<HTMLElement>();
  readonly label = input.required<string>();
  readonly content = input.required<TemplateRef<unknown>>();
  readonly preferSide = input(false, { transform: booleanAttribute });
  readonly modal = input(true, { transform: booleanAttribute });

  readonly isOpen = signal(false);

  readonly positions = computed<ConnectedPosition[]>(() =>
    this.preferSide()
      ? [...sidePositions, ...verticalPositions]
      : verticalPositions
  );

  toggle(): void {
    this.isOpen.set(!this.isOpen());
  }

  close(): void {
    this.isOpen.set(false);
  }
}
