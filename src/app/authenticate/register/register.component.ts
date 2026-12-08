import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastrService } from '../../service/SystemService/toastr.service';
import { AuthService } from '../../service/AuthService/auth-service.service';
import { RegisterRequest } from '../../dto/request/Auth/RegisterRequest';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent implements OnInit {
  registerForm!: FormGroup;
  isLoading = false;
  submitted = false;
  errorMessage = '';
  hidePassword = true;
  hideConfirmPassword = true;
  passwordMismatch = false;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.registerForm = this.fb.group({
      fullName: ['', [Validators.required]],
      username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
      email: ['', [Validators.required, Validators.email]],
      phoneNumber: ['', [Validators.maxLength(15)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]]
    });

    this.registerForm.valueChanges.subscribe(() => {
      this.passwordMismatch = false;
    });
  }

  get username() { return this.registerForm.get('username'); }
  get email() { return this.registerForm.get('email'); }
  get password() { return this.registerForm.get('password'); }
  get confirmPassword() { return this.registerForm.get('confirmPassword'); }
  get fullName() { return this.registerForm.get('fullName'); }
  get phoneNumber() { return this.registerForm.get('phoneNumber'); }

  togglePassword(): void {
    this.hidePassword = !this.hidePassword;
  }

  toggleConfirmPassword(): void {
    this.hideConfirmPassword = !this.hideConfirmPassword;
  }

  onSubmit(): void {
    this.submitted = true;
    this.errorMessage = '';

    if (this.registerForm.invalid) {
      this.toastr.warning('Thiếu thông tin', 'Vui lòng điền đầy đủ thông tin hợp lệ');
      return;
    }

    const { password, confirmPassword } = this.registerForm.value;
    if (password !== confirmPassword) {
      this.passwordMismatch = true;
      this.toastr.error('Lỗi xác nhận', 'Mật khẩu xác nhận không khớp');
      return;
    }

    this.isLoading = true;

    const request: RegisterRequest = {
      username: this.registerForm.value.username,
      password: this.registerForm.value.password,
      confirm_password: this.registerForm.value.confirmPassword,
      full_name: this.registerForm.value.fullName,
      email: this.registerForm.value.email,
      phone_number: this.registerForm.value.phoneNumber || undefined
    };

    this.authService.register(request).subscribe({
      next: () => {
        this.isLoading = false;
        this.toastr.success('Đăng ký thành công', 'Tài khoản nhân viên đã được tạo. Vui lòng đăng nhập!');
        this.router.navigate(['/login']);
      },
      error: (error: { error?: { message?: string } }) => {
        this.isLoading = false;
        this.errorMessage = error.error?.message || 'Đăng ký thất bại';
        this.toastr.error('Lỗi đăng ký', this.errorMessage);
      }
    });
  }
}
