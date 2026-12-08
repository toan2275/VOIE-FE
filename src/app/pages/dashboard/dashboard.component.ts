import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Subject, catchError, of, takeUntil } from 'rxjs';
import { HealthResponse } from '../../dto/response/Health/HealthResponse';
import { SIDEBAR_NAV_SECTIONS, SidebarNavSection } from '../../helper/constraint/sidebar-nav';
import { AuthService } from '../../service/AuthService/auth-service.service';
import { HealthService } from '../../service/HealthService/health.service';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit, OnDestroy {
  username = '';
  roles: string[] = [];
  permissions: string[] = [];

  healthLoading = true;
  healthError = false;
  healthData: HealthResponse | null = null;
  backendStatus = 'Đang kiểm tra...';

  visibleNavSections: SidebarNavSection[] = [];
  private readonly allSections: SidebarNavSection[] = SIDEBAR_NAV_SECTIONS.filter(
    (sec) => sec.title !== 'Tài khoản'
  );
  private destroy$ = new Subject<void>();

  constructor(
    private authService: AuthService,
    private healthService: HealthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.authService.authState$
      .pipe(takeUntil(this.destroy$))
      .subscribe((state) => {
        this.username = state.username || 'User';
        this.roles = state.roles || [];
        this.permissions = state.permissions || [];
        this.visibleNavSections = this.filterSections(this.permissions);
      });

    this.loadHealth();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadHealth(): void {
    this.healthLoading = true;
    this.healthError = false;
    this.backendStatus = 'Đang kiểm tra...';

    this.healthService
      .getHealth()
      .pipe(
        takeUntil(this.destroy$),
        catchError(() => of(null))
      )
      .subscribe((res) => {
        this.healthLoading = false;
        if (res?.success && res.data?.status === 'UP') {
          this.healthData = res.data;
          this.healthError = false;
          this.backendStatus = 'UP (VOIE-BE Ready)';
        } else {
          this.healthData = null;
          this.healthError = true;
          this.backendStatus = 'Offline';
        }
      });
  }

  get llmSummaryText(): string {
    const llm = this.healthData?.llm;
    if (!llm) return 'Chưa có dữ liệu';
    const providers: string[] = [];
    if (llm.gemini_configured) providers.push('Gemini');
    if (llm.openai_configured) providers.push('OpenAI');
    if (providers.length > 0) return providers.join(' · ');
    return llm.offline_fallback_available ? 'Offline Fallback' : 'Chưa cấu hình';
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  private filterSections(permissions: string[]): SidebarNavSection[] {
    return this.allSections
      .map((section) => ({
        ...section,
        items: section.items.filter(
          (item) =>
            !item.requiredPermissions?.length ||
            item.requiredPermissions.some((permission) => permissions.includes(permission))
        )
      }))
      .filter((section) => section.items.length > 0);
  }
}
