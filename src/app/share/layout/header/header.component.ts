import { Component, OnInit, OnDestroy, Output, EventEmitter, HostListener, ElementRef } from '@angular/core';
import { Router, NavigationEnd, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../service/AuthService/auth-service.service';
import { ToastrService } from '../../../service/SystemService/toastr.service';
import { HealthService } from '../../../service/HealthService/health.service';
import { filter, takeUntil, catchError } from 'rxjs/operators';
import { of, Subject } from 'rxjs';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css']
})
export class HeaderComponent implements OnInit, OnDestroy {
  @Output() mobileSidebarToggle = new EventEmitter<void>();

  pageTitle = 'Dashboard';
  pageSubtitle = 'Tổng quan hệ thống trích xuất đơn hàng VOIE';

  username = 'Guest';
  avatarInitial = 'V';
  roleDisplay = 'Nhân viên chốt đơn';

  backendOnline: boolean | null = null;
  defaultEngine = 'M3_hybrid_ner_norm';
  userMenuOpen = false;

  private destroy$ = new Subject<void>();

  constructor(
    private authService: AuthService,
    private router: Router,
    private activatedRoute: ActivatedRoute,
    private toastr: ToastrService,
    private healthService: HealthService,
    private elementRef: ElementRef<HTMLElement>
  ) {}

  ngOnInit(): void {
    this.updatePageInfo();
    this.checkBackendHealth();

    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd), takeUntil(this.destroy$))
      .subscribe(() => {
        this.userMenuOpen = false;
        this.updatePageInfo();
      });

    this.authService.authState$
      .pipe(takeUntil(this.destroy$))
      .subscribe(state => {
        if (state.isAuthenticated && state.username) {
          this.username = state.username;
          this.avatarInitial = state.username.charAt(0).toUpperCase();
          const roles = (state.roles || []).map((r) => (r || '').trim().toUpperCase());
          if (roles.includes('ADMIN')) {
            this.roleDisplay = 'Quản trị viên';
          } else if (roles.includes('MANAGER')) {
            this.roleDisplay = 'Quản lý';
          } else {
            this.roleDisplay = 'Nhân viên chốt đơn';
          }
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.userMenuOpen && !this.elementRef.nativeElement.contains(event.target as Node)) {
      this.userMenuOpen = false;
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.userMenuOpen = false;
  }

  toggleUserMenu(): void {
    this.userMenuOpen = !this.userMenuOpen;
  }

  checkBackendHealth(): void {
    this.backendOnline = null;
    this.healthService.getHealth()
      .pipe(
        takeUntil(this.destroy$),
        catchError(() => of(null))
      )
      .subscribe((res) => {
        if (res?.success && res.data?.status === 'UP') {
          this.backendOnline = true;
          this.defaultEngine = res.data.default_method || 'M3_hybrid_ner_norm';
        } else {
          this.backendOnline = false;
        }
      });
  }

  private updatePageInfo(): void {
    let route = this.activatedRoute;
    while (route.firstChild) {
      route = route.firstChild;
    }

    route.data.subscribe(data => {
      this.pageTitle = data['title'] || 'Dashboard';
      this.pageSubtitle = data['subtitle'] || '';
    });
  }

  viewProfile(): void {
    this.userMenuOpen = false;
    this.router.navigate(['/account/profile']);
  }

  changePassword(): void {
    this.userMenuOpen = false;
    this.router.navigate(['/account/change-password']);
  }

  settings(): void {
    this.userMenuOpen = false;
    this.router.navigate(['/account/settings']);
  }

  logout(): void {
    this.userMenuOpen = false;
    this.authService.logout();
    this.toastr.success('Thành công', 'Đăng xuất thành công');
    this.router.navigate(['/login']);
  }

  toggleMobileSidebar(): void {
    this.mobileSidebarToggle.emit();
  }
}
