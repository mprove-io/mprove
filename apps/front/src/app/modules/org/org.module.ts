import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { TippyDirective } from '@ngneat/helipopper';
import { NgScrollbarModule } from 'ngx-scrollbar';
import { PaginationComponent } from '../shared/pagination/pagination.component';
import { SharedModule } from '../shared/shared.module';
import { OrganizationSettingsComponent } from './org-account/organization-settings.component';
import { OrgUsersComponent } from './org-users/org-users.component';

@NgModule({
  declarations: [OrganizationSettingsComponent, OrgUsersComponent],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    SharedModule,
    PaginationComponent,
    TippyDirective,
    NgScrollbarModule
  ]
})
export class OrgModule {}
