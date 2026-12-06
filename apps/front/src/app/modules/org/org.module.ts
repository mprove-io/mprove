import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { TippyDirective } from '@ngneat/helipopper';
import { NgxPaginationModule } from 'ngx-pagination';
import { NgScrollbarModule } from 'ngx-scrollbar';
import { SharedModule } from '../shared/shared.module';
import { OrganizationSettingsComponent } from './org-account/organization-settings.component';
import { OrgUsersComponent } from './org-users/org-users.component';

@NgModule({
  declarations: [OrganizationSettingsComponent, OrgUsersComponent],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    SharedModule,
    NgxPaginationModule,
    TippyDirective,
    NgScrollbarModule
  ]
})
export class OrgModule {}
