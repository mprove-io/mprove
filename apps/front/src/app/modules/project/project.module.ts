import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { TippyDirective } from '@ngneat/helipopper';
import { NgScrollbarModule } from 'ngx-scrollbar';
import { UiSwitchModule } from 'ngx-ui-switch';
import { PaginationComponent } from '../shared/pagination/pagination.component';
import { SearchablePickerComponent } from '../shared/searchable-picker/searchable-picker.component';
import { SharedModule } from '../shared/shared.module';
import { ProjectConnectionsComponent } from './project-connections/project-connections.component';
import { ProjectEnvironmentsComponent } from './project-environments/project-environments.component';
import { ProjectGivensComponent } from './project-givens/project-givens.component';
import { ProjectSettingsComponent } from './project-info/project-settings.component';
import { ProjectProvidersComponent } from './project-providers/project-providers.component';
import { ProjectRolesComponent } from './project-roles/project-roles.component';
import { ProjectUsersComponent } from './project-users/project-users.component';

@NgModule({
  declarations: [
    ProjectSettingsComponent,
    ProjectUsersComponent,
    ProjectConnectionsComponent,
    ProjectProvidersComponent,
    ProjectEnvironmentsComponent,
    ProjectGivensComponent,
    ProjectRolesComponent
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    SharedModule,
    RouterModule,
    PaginationComponent,
    SearchablePickerComponent,
    TippyDirective,
    UiSwitchModule,
    NgScrollbarModule
  ]
})
export class ProjectModule {}
