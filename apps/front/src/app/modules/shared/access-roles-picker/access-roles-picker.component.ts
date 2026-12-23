import {
  Component,
  computed,
  input,
  linkedSignal,
  model,
  viewChild
} from '@angular/core';
import type { Role } from '#common/types/backend/parts/role';
import type { Space } from '#common/types/blockml/parts/space';
import type { AccessRoleCombined } from '#common/types/shared/access-role-combined';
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
  readonly spaces = input.required<Space[]>();
  readonly selectedSpace = input.required<string>();

  readonly selectedAccessRoles = model.required<string[]>();
  readonly draftRoles = linkedSignal(() => this.selectedAccessRoles());

  readonly roleSelect = viewChild.required<FormPickerComponent>('roleSelect');

  readonly combinedAccessRoles = computed(() =>
    this.combineRoles({ directRoles: this.selectedAccessRoles() })
  );

  readonly draftCombinedRoles = computed(() =>
    this.combineRoles({ directRoles: this.draftRoles() })
  );

  private combineRoles(item: { directRoles: string[] }): AccessRoleCombined[] {
    let { directRoles } = item;

    let selectedSpace: Space = this.spaces()?.find(
      x => x.space === this.selectedSpace()
    );

    let combinedAccessRoles: AccessRoleCombined[] = (
      selectedSpace?.accessRolesCombined ?? []
    ).map(x => ({
      role: x.role,
      isDirect: false
    }));

    directRoles.forEach(role => {
      let existingRole: AccessRoleCombined = combinedAccessRoles.find(
        x => x.role === role
      );

      if (existingRole) {
        existingRole.isDirect = true;
      } else {
        combinedAccessRoles.push({ role: role, isDirect: true });
      }
    });

    return combinedAccessRoles;
  }

  apply(): void {
    this.selectedAccessRoles.set(this.draftRoles());

    this.close();
  }

  close() {
    this.roleSelect().close();
  }
}
