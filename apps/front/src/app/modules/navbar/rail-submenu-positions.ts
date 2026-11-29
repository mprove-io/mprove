import type { ConnectedPosition } from '@angular/cdk/overlay';

// Align the first item with its trigger, leaving a small horizontal gap.
export const railSubmenuPositions: ConnectedPosition[] = [
  {
    originX: 'end',
    originY: 'top',
    overlayX: 'start',
    overlayY: 'top',
    offsetX: 3,
    offsetY: -7
  },
  {
    originX: 'start',
    originY: 'top',
    overlayX: 'end',
    overlayY: 'top',
    offsetX: -3,
    offsetY: -7
  }
];
