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
  readonly align = input<ConnectedPosition['overlayX']>('end');
  readonly modal = input(true, { transform: booleanAttribute });

  readonly isOpen = signal(false);

  readonly positions = computed<ConnectedPosition[]>(() => {
    let align: ConnectedPosition['overlayX'] = this.align();

    let alignedPositions: ConnectedPosition[] = verticalPositions.map(
      position => ({
        ...position,
        originX: align,
        overlayX: align
      })
    );

    let positions: ConnectedPosition[] = this.preferSide()
      ? [...sidePositions, ...alignedPositions]
      : alignedPositions;

    return positions;
  });

  toggle(): void {
    this.isOpen.set(!this.isOpen());
  }

  close(): void {
    this.isOpen.set(false);
  }
}
