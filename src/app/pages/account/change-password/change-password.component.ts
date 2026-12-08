import { Component } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { AuthService } from '../../../service/AuthService/auth-service.service';
import { ApiErrorService } from '../../../service/SystemService/api-error.service';
import { ToastrService } from '../../../service/SystemService/toastr.service';

@Component({
  selector: 'app-change-password',
  templateUrl: './change-password.component.html',
  styleUrls: ['./change-password.component.css']
})
export class ChangePasswordComponent {
  passwordForm: FormGroup;
  isLoading = false;
  showOldPassword = false;
  showNewPassword = false;
  showConfirmPassword = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private toastr: ToastrService,
    private apiError: ApiErrorService
  ) {
    this.passwordForm = this.fb.group(
      {
        old_password: ['', [Validators.required]],
        new_password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(100)]],
        confirm_password: ['', [Validators.required]]
      },
      { validators: [this.passwordsMatchValidator] }
    );
  }

  get oldPasswordCtrl(): AbstractControl | null {
    return this.passwordForm.get('old_password');
  }

  get newPasswordCtrl(): AbstractControl | null {
    return this.passwordForm.get('new_password');
  }

  get confirmPasswordCtrl(): AbstractControl | null {
    return this.passwordForm.get('confirm_password');
  }

  private passwordsMatchValidator(group: AbstractControl): ValidationErrors | null {
    const next = group.get('new_password')?.value;
    const confirm = group.get('confirm_password')?.value;
    return next && confirm && next !== confirm ? { passwordMismatch: true } : null;
  }

  onSubmit(): void {
    if (this.passwordForm.invalid || this.isLoading) {
      this.passwordForm.markAllAsTouched();
      this.toastr.warning('Thiếu thông tin', 'Vui lòng kiểm tra lại các trường mật khẩu.');
      return;
    }

    this.isLoading = true;
    this.authService
      .changePassword({
        old_password: String(this.oldPasswordCtrl?.value || ''),
        new_password: String(this.newPasswordCtrl?.value || '')
      })
      .subscribe({
        next: (res) => {
          this.isLoading = false;
          this.toastr.success(res.message || 'Đổi mật khẩu thành công!', 'Thành công');
          this.passwordForm.reset();
        },
        error: (err) => {
          this.isLoading = false;
          const apiErr = this.apiError.normalize(err, 'Không thể đổi mật khẩu');
          this.toastr.error(apiErr.message, apiErr.title);
        }
      });
  }
}
