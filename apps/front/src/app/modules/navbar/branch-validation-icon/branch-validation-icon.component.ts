import { Component, Input } from '@angular/core';
import type { BranchValidationStatus } from '#common/types/backend/parts/branches/branch-validation-status';

@Component({
  standalone: false,
  selector: 'm-branch-validation-icon',
  host: { class: 'contents' },
  template: `
    @if (status && status !== 'valid') {
      <m-exclamation-icon
        class="shrink-0 [&>svg]:size-6"
        [class.text-amber-500]="status === 'empty'"
        [class.text-rose-300]="status === 'stale'"
        [class.text-r1]="status === 'invalid'"
        role="img"
        [attr.aria-label]="label[status]"
        [tp]="label[status]"
        [tpPlacement]="isSideMenu ? 'right' : 'bottom'"
      ></m-exclamation-icon>
    }
  `
})
export class BranchValidationIconComponent {
  @Input() status?: BranchValidationStatus;

  @Input() isSideMenu = false;

  readonly label: Record<BranchValidationStatus, string> = {
    empty: 'Validation needed. Charts are unavailable.',
    stale: 'Validation needed. Showing the last validated version.',
    invalid: 'Validation errors',
    valid: 'Valid'
  };
}
