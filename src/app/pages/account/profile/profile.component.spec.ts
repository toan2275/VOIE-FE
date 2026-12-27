import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';
import { ApiResponse } from '../../../dto/response/ApiResponse';
import { AuthService } from '../../../service/AuthService/auth-service.service';
import { ApiErrorService } from '../../../service/SystemService/api-error.service';
import { ToastrService } from '../../../service/SystemService/toastr.service';
import { UserManagementService } from '../../../service/UserService/user-management.service';
import { ErrorBannerComponent } from '../../../share/error-banner/error-banner.component';
import { ProfileComponent } from './profile.component';

describe('ProfileComponent', () => {
  let component: ProfileComponent;
  let fixture: ComponentFixture<ProfileComponent>;
  let userSvcSpy: jasmine.SpyObj<UserManagementService>;
  let authSvcSpy: jasmine.SpyObj<AuthService>;
  let toastrSpy: jasmine.SpyObj<ToastrService>;

  beforeEach(async () => {
    userSvcSpy = jasmine.createSpyObj<UserManagementService>('UserManagementService', [
      'getMyProfile',
      'updateMyProfile'
    ]);
    authSvcSpy = jasmine.createSpyObj<AuthService>('AuthService', [
      'ensurePermissionsLoaded',
      'checkPermission'
    ]);
    toastrSpy = jasmine.createSpyObj<ToastrService>('ToastrService', ['success', 'warning', 'error']);

    const wrap = <T>(data: T): ApiResponse<T> => ({
      success: true,
      error_code: null,
      message: 'OK',
      data,
      field_errors: null,
      timestamp: '2026-12-27T00:00:00Z'
    });

    userSvcSpy.getMyProfile.and.returnValue(
      of(
        wrap({
          id: 'acc-1',
          username: 'staff',
          status: 'ACTIVE' as const,
          first_name: 'Nguyen',
          last_name: 'Staff',
          email: 'staff@voie.vn',
          phone_number: '0912345678',
          address: 'Ha Noi',
          roles: ['ROLE_STAFF']
        })
      )
    );
    authSvcSpy.ensurePermissionsLoaded.and.returnValue(
      of(['PERM_ORDER_READ', 'PERM_ORDER_EXTRACT', 'PERM_POST_READ'])
    );
    userSvcSpy.updateMyProfile.and.returnValue(
      of(
        wrap({
          id: 'acc-1',
          username: 'staff',
          status: 'ACTIVE' as const,
          first_name: 'Tran',
          last_name: 'Staff',
          email: 'staff@voie.vn',
          phone_number: '0912345678',
          address: 'Ha Noi',
          roles: ['ROLE_STAFF']
        })
      )
    );
    authSvcSpy.checkPermission.and.returnValue(of(wrap({ allowed: true })));

    await TestBed.configureTestingModule({
      declarations: [ProfileComponent, ErrorBannerComponent],
      imports: [ReactiveFormsModule, FormsModule, RouterTestingModule],
      providers: [
        { provide: UserManagementService, useValue: userSvcSpy },
        { provide: AuthService, useValue: authSvcSpy },
        { provide: ToastrService, useValue: toastrSpy },
        ApiErrorService
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProfileComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should load current user profile and grouped RBAC permissions', () => {
    expect(component.profile?.username).toBe('staff');
    expect(component.permissions.length).toBe(3);
    expect(component.filteredPermissionGroups.length).toBe(2);
  });

  it('should update personal profile via PUT /users/me', () => {
    component.profileForm.patchValue({ first_name: 'Tran', email: 'staff@voie.vn' });
    component.saveProfile();
    expect(userSvcSpy.updateMyProfile).toHaveBeenCalledWith(
      jasmine.objectContaining({ first_name: 'Tran', email: 'staff@voie.vn' })
    );
    expect(toastrSpy.success).toHaveBeenCalled();
  });

  it('should check specific RBAC permission', () => {
    component.checkResource = 'ORDER';
    component.checkAction = 'READ';
    component.runPermissionCheck();
    expect(authSvcSpy.checkPermission).toHaveBeenCalledWith({ resource: 'ORDER', action: 'READ' });
    expect(component.checkResult?.allowed).toBeTrue();
  });
});
