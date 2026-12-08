import { CdkMenuItem } from '@angular/cdk/menu';
import { Directive, input, linkedSignal } from '@angular/core';

@Directive({
  selector: '[mExpandableMenuItem]',
  exportAs: 'mExpandableMenuItem',
  providers: [
    { provide: CdkMenuItem, useExisting: ExpandableMenuItemDirective }
  ],
  host: {
    '[attr.aria-expanded]': 'isExpanded()'
  }
})
export class ExpandableMenuItemDirective extends CdkMenuItem {
  readonly isInitiallyExpanded = input(false);

  private readonly expanded = linkedSignal(() => this.isInitiallyExpanded());

  readonly isExpanded = this.expanded.asReadonly();

  override trigger(): void {
    if (!this.disabled) {
      this.expanded.update(isExpanded => !isExpanded);
      super.trigger({ keepOpen: true });
    }
  }
}
