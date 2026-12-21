import { CodeEditor, DiffEditor } from '@acrodata/code-editor';
import { TreeModule } from '@ali-hm/angular-tree-component';
import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { TippyDirective } from '@ngneat/helipopper';
import { RemarkModule } from 'ngx-remark';
import { NgScrollbarModule } from 'ngx-scrollbar';
import { NgxSpinnerModule } from 'ngx-spinner';
import { UiSwitchModule } from 'ngx-ui-switch';
import { ChatModule } from '../chat/chat.module';
import { SharedModule } from '../shared/shared.module';
import { BuilderComponent } from './builder.component';
import { BuilderLeftComponent } from './builder-left/builder-left.component';
import { FileOptionsComponent } from './builder-left/file-options/file-options.component';
import { FilesRightPanelToggleComponent } from './builder-left/files-right-panel-toggle/files-right-panel-toggle.component';
import { FolderOptionsComponent } from './builder-left/folder-options/folder-options.component';
import { BuilderRightComponent } from './builder-right/builder-right.component';
import { DebugEventsPanelComponent } from './builder-right/debug-events-panel/debug-events-panel.component';
import { SchemasComponent } from './builder-right/schemas/schemas.component';
import { SecondFileComponent } from './builder-right/second-file/second-file.component';
import { SessionInfoComponent } from './builder-right/session-info/session-info.component';
import { BlockmlErrorsComponent } from './builder-right/validation-status/blockml-errors/blockml-errors.component';
import { ValidationStatusComponent } from './builder-right/validation-status/validation-status.component';
import { DiffScrollDirective } from './diff-scroll.directive';
import { EditorFilePickerComponent } from './editor-file-picker/editor-file-picker.component';
import { FileEditorComponent } from './file-editor/file-editor.component';
import { RepoOptionsComponent } from './repo-options/repo-options.component';
import { ResolveMergeDialogComponent } from './resolve-merge-dialog/resolve-merge-dialog.component';
import { SelectFileComponent } from './select-file/select-file.component';
import { SessionsComponent } from './sessions/sessions.component';

@NgModule({
  declarations: [
    BuilderComponent,
    BuilderLeftComponent,
    FilesRightPanelToggleComponent,
    FolderOptionsComponent,
    FileOptionsComponent,
    DiffScrollDirective,
    FileEditorComponent,
    ResolveMergeDialogComponent,
    RepoOptionsComponent,
    SelectFileComponent,
    BuilderRightComponent,
    DebugEventsPanelComponent,
    SecondFileComponent,
    SchemasComponent,
    SessionsComponent,
    BlockmlErrorsComponent,
    ValidationStatusComponent,
    SessionInfoComponent
  ],
  imports: [
    CommonModule,
    EditorFilePickerComponent,
    FormsModule,
    ReactiveFormsModule,
    SharedModule,
    ChatModule,
    RouterModule,
    TreeModule,
    TippyDirective,
    CodeEditor,
    DiffEditor,
    NgxSpinnerModule,
    NgScrollbarModule,
    UiSwitchModule,
    ...RemarkModule
  ]
})
export class BuilderModule {}
