import { Component, input, model, output, viewChild } from '@angular/core';
import type { Role } from '#common/types/backend/parts/role';
import type { AccessRoleCombined } from '#common/types/shared/access-role-combined';
import { railMenuTooltip } from '#front/app/modules/navbar/rail-menu-tooltip';
import type { FormPickerComponent } from '#front/app/modules/shared/form-picker/form-picker.component';

@Component({
  selector: 'm-access-roles-picker',
  standalone: false,
  templateUrl: './access-roles-picker.component.html',
  host: { class: 'block w-96 max-w-full' }
})
export class AccessRolesPickerComponent {
  readonly pickerId = input.required<string>();
  readonly roles = input.required<Role[]>();
  readonly combinedAccessRoles = input.required<AccessRoleCombined[]>();

  readonly selectedAccessRoles = model.required<string[]>();
  readonly selectionChange = output<void>();

  readonly roleSelect = viewChild.required<FormPickerComponent>('roleSelect');

  readonly menuTooltip = railMenuTooltip;
  rolesAtOpen?: AccessRoleCombined[];

  close() {
    this.roleSelect().close();
  }
}
