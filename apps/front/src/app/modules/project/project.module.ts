import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { TippyDirective } from '@ngneat/helipopper';
import { NgxPaginationModule } from 'ngx-pagination';
import { NgScrollbarModule } from 'ngx-scrollbar';
import { UiSwitchModule } from 'ngx-ui-switch';
import { SharedModule } from '../shared/shared.module';
import { ProjectConnectionsComponent } from './project-connections/project-connections.component';
import { ProjectEnvironmentsComponent } from './project-environments/project-environments.component';
import { ProjectGivensComponent } from './project-givens/project-givens.component';
import { ProjectSettingsComponent } from './project-info/project-settings.component';
import { ProjectProvidersComponent } from './project-providers/project-providers.component';
import { ProjectRolesComponent } from './project-roles/project-roles.component';
import { ProjectSandboxProviderComponent } from './project-sandbox-provider/project-sandbox-provider.component';
import { ProjectTeamComponent } from './project-team/project-team.component';

@NgModule({
  declarations: [
    ProjectSettingsComponent,
    ProjectTeamComponent,
    ProjectConnectionsComponent,
    ProjectProvidersComponent,
    ProjectEnvironmentsComponent,
    ProjectGivensComponent,
    ProjectRolesComponent,
    ProjectSandboxProviderComponent
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    SharedModule,
    RouterModule,
    NgxPaginationModule,
    TippyDirective,
    NgScrollbarModule,
    UiSwitchModule
  ]
})
export class ProjectModule {}
