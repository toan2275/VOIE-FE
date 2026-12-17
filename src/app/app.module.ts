import { CommonModule } from '@angular/common';
import { HTTP_INTERCEPTORS, HttpClientModule } from '@angular/common/http';
import { NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { ToastrModule } from 'ngx-toastr';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { LoginComponent } from './authenticate/login/login.component';
import { RegisterComponent } from './authenticate/register/register.component';
import { ChangePasswordComponent } from './pages/account/change-password/change-password.component';
import { ProfileComponent } from './pages/account/profile/profile.component';
import { SettingsComponent } from './pages/account/settings/settings.component';
import { AuditLogsComponent } from './pages/audit-logs/audit-logs.component';
import { BenchmarksComponent } from './pages/benchmarks/benchmarks.component';
import { CatalogVariantsComponent } from './pages/catalog-variants/catalog-variants.component';
import { CatalogComponent } from './pages/catalog/catalog.component';
import { ChannelsComponent } from './pages/channels/channels.component';
import { CustomersComponent } from './pages/customers/customers.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { HitlFeedbackComponent } from './pages/hitl-feedback/hitl-feedback.component';
import { InboxComponent } from './pages/inbox/inbox.component';
import { LlmAssistantComponent } from './pages/llm-assistant/llm-assistant.component';
import { NotFoundComponent } from './pages/not-found/not-found.component';
import { OrdersComponent } from './pages/orders/orders.component';
import { RbacComponent } from './pages/rbac/rbac.component';
import { ReportsComponent } from './pages/reports/reports.component';
import { SalePostsComponent } from './pages/sale-posts/sale-posts.component';
import { ShopComponent } from './pages/shop/shop.component';
import { UsersComponent } from './pages/users/users.component';
import { WorkbenchComponent } from './pages/workbench/workbench.component';
import { HasAnyPermissionDirective } from './security/directives/has-any-permission.directive';
import { ErrorInterceptor } from './security/interceptors/error.interceptor';
import { JwtInterceptor } from './security/interceptors/jwt.interceptor';
import { ErrorBannerComponent } from './share/error-banner/error-banner.component';
import { FooterComponent } from './share/layout/footer/footer.component';
import { HeaderComponent } from './share/layout/header/header.component';
import { SidebarComponent } from './share/layout/sidebar/sidebar.component';
import { ModalDialogComponent } from './share/modal-dialog/modal-dialog.component';
import { ModuleScaffoldComponent } from './share/module-scaffold/module-scaffold.component';
import { PaginationComponent } from './share/pagination/pagination.component';
import { ThemeSwitcherComponent } from './share/theme-switcher/theme-switcher.component';
import { ToastrComponent } from './share/toastr/toastr.component';

@NgModule({
  declarations: [
    AppComponent,
    LoginComponent,
    RegisterComponent,
    DashboardComponent,
    BenchmarksComponent,
    WorkbenchComponent,
    LlmAssistantComponent,
    OrdersComponent,
    CatalogComponent,
    CatalogVariantsComponent,
    SalePostsComponent,
    ChannelsComponent,
    CustomersComponent,
    InboxComponent,
    UsersComponent,
    RbacComponent,
    ReportsComponent,
    AuditLogsComponent,
    HitlFeedbackComponent,
    ShopComponent,
    ProfileComponent,
    ChangePasswordComponent,
    SettingsComponent,
    NotFoundComponent,
    SidebarComponent,
    HeaderComponent,
    FooterComponent,
    ModalDialogComponent,
    ErrorBannerComponent,
    PaginationComponent,
    ModuleScaffoldComponent,
    ThemeSwitcherComponent,
    ToastrComponent
  ],
  imports: [
    BrowserModule,
    CommonModule,
    BrowserAnimationsModule,
    AppRoutingModule,
    ReactiveFormsModule,
    FormsModule,
    HttpClientModule,
    HasAnyPermissionDirective,
    ToastrModule.forRoot({
      timeOut: 3000,
      positionClass: 'toast-top-right',
      preventDuplicates: true,
      progressBar: true,
      closeButton: true,
      newestOnTop: true,
      tapToDismiss: true,
      maxOpened: 1,
      autoDismiss: true
    })
  ],
  providers: [
    { provide: HTTP_INTERCEPTORS, useClass: JwtInterceptor, multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: ErrorInterceptor, multi: true }
  ],
  bootstrap: [AppComponent]
})
export class AppModule {}
