import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, of } from 'rxjs';
import { AuthService } from '../../service/AuthService/auth-service.service';
import { HealthService } from '../../service/HealthService/health.service';
import { SIDEBAR_NAV_SECTIONS, SidebarNavSection } from '../../helper/constraint/sidebar-nav';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {
  username = '';
  roles: string[] = [];
  permissions: string[] = [];
  backendStatus = 'Đang kiểm tra...';
  readonly navSections: SidebarNavSection[] = SIDEBAR_NAV_SECTIONS.filter(
    (sec) => sec.title !== 'Tài khoản'
  );

  constructor(
    private authService: AuthService,
    private healthService: HealthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.authService.authState$.subscribe((state) => {
      this.username = state.username || 'User';
      this.roles = state.roles || [];
      this.permissions = state.permissions || [];
    });

    this.healthService
      .getHealth()
      .pipe(catchError(() => of(null)))
      .subscribe((res) => {
        this.backendStatus = res?.data?.status === 'UP' ? 'UP (VOIE-BE Ready)' : 'Offline';
      });
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
