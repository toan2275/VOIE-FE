import { Injectable, OnDestroy } from '@angular/core';
import { interval, Subscription } from 'rxjs';
import { AuthStorageService } from './AuthStorage/auth-storage.service';
import { AuthService } from './auth-service.service';
import { ToastrService } from '../SystemService/toastr.service';
import { Router } from '@angular/router';
import { ApiResponse } from '../../dto/response/ApiResponse';
import { RefreshTokenResponse } from '../../dto/response/Auth/RefreshTokenResponse';

@Injectable({
  providedIn: 'root'
})
export class TokenExpiryService implements OnDestroy {
  private checkInterval = 60000;
  private warningTime = 120000;
  private subscription?: Subscription;

  constructor(
    private authStorage: AuthStorageService,
    private authService: AuthService,
    private toastr: ToastrService,
    private router: Router
  ) {}

  startMonitoring(): void {
    if (this.subscription) {
      return;
    }

    this.subscription = interval(this.checkInterval).subscribe(() => {
      this.checkTokenExpiry();
    });

    this.checkTokenExpiry();
  }

  stopMonitoring(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
      this.subscription = undefined;
    }
  }

  private checkTokenExpiry(): void {
    const accessExpiresAt = this.authStorage.getAccessTokenExpiresAt();
    const refreshExpiresAt = this.authStorage.getRefreshTokenExpiresAt();

    if (!accessExpiresAt || !refreshExpiresAt) {
      return;
    }

    const now = Date.now();
    const accessTimeLeft = accessExpiresAt - now;
    const refreshTimeLeft = refreshExpiresAt - now;

    if (refreshTimeLeft <= 0) {
      this.handleRefreshExpired();
      return;
    }

    if (accessTimeLeft <= 0) {
      this.handleAccessExpired();
      return;
    }

    if (accessTimeLeft <= this.warningTime) {
      this.showWarning(accessTimeLeft);
    }
  }

  private showWarning(timeLeft: number): void {
    const minutes = Math.ceil(timeLeft / 60000);
    this.toastr.warning(
      'Cảnh báo phiên',
      'Phiên đăng nhập sẽ hết sau ' + minutes + ' phút. Hệ thống sẽ tự làm mới.'
    );
  }

  private handleAccessExpired(): void {
    const refreshExpiresAt = this.authStorage.getRefreshTokenExpiresAt();
    const now = Date.now();

    if (refreshExpiresAt && refreshExpiresAt > now) {
      this.refreshToken();
    } else {
      this.handleRefreshExpired();
    }
  }

  private handleRefreshExpired(): void {
    this.toastr.warning(
      'Hết phiên',
      'Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.'
    );
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  private refreshToken(): void {
    const tokens = this.authStorage.getTokens();
    if (!tokens?.refreshToken) {
      this.handleRefreshExpired();
      return;
    }

    const requestSessionVersion = this.authService.getSessionVersion();
    this.authService.refreshToken({ refresh_token: tokens.refreshToken }).subscribe({
      next: (res: ApiResponse<RefreshTokenResponse>) => {
        if (!this.authService.isCurrentSession(requestSessionVersion)) {
          return;
        }

        if (res.success && res.data) {
          this.authService.setSession({
            accessToken: res.data.access_token,
            refreshToken: tokens.refreshToken,
            accessTokenExpiresAt: Number(res.data.expire_access_token),
            refreshTokenExpiresAt: Number(tokens.refreshTokenExpiresAt)
          });
          this.toastr.success('Thành công', 'Đã làm mới phiên đăng nhập.');
        } else {
          this.handleRefreshExpired();
        }
      },
      error: () => {
        if (this.authService.isCurrentSession(requestSessionVersion)) {
          this.handleRefreshExpired();
        }
      }
    });
  }

  ngOnDestroy(): void {
    this.stopMonitoring();
  }
}
