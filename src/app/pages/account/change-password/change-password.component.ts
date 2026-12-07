import { Component } from '@angular/core';
import { ScaffoldEndpointItem, ScaffoldFeatureItem } from '../../../share/module-scaffold/module-scaffold.component';

@Component({
  selector: 'app-change-password',
  templateUrl: './change-password.component.html'
})
export class ChangePasswordComponent {
  readonly endpoints: ScaffoldEndpointItem[] = [
    { method: 'POST', path: '/api/v1/auth/change-password', purpose: 'Đổi mật khẩu tài khoản hiện tại', permission: 'Authenticated' }
  ];

  readonly features: ScaffoldFeatureItem[] = [
    { title: 'Xác thực mật khẩu cũ', description: 'Kiểm tra mật khẩu hiện tại trước khi mã hóa BCrypt mật khẩu mới.', phase: 'Skeleton' },
    { title: 'Kiểm tra độ mạnh mật khẩu', description: 'Yêu cầu tối thiểu 6 ký tự và khác mật khẩu cũ.', phase: 'Skeleton' }
  ];
}
