import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { PaginationComponent } from '../shared/pagination/pagination.component';
import { SharedModule } from '../shared/shared.module';
import { ServerUsersComponent } from './server-users.component';

@NgModule({
  declarations: [ServerUsersComponent],
  imports: [CommonModule, SharedModule, PaginationComponent]
})
export class ServerUsersModule {}
