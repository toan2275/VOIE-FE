import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router, NavigationEnd, ActivatedRoute } from '@angular/router';
import { Subject } from 'rxjs';
import { filter, takeUntil } from 'rxjs/operators';
import { AuthService } from './service/AuthService/auth-service.service';
import { ThemeService } from './service/SystemService/theme.service';
import { TokenExpiryService } from './service/AuthService/token-expiry.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit, OnDestroy {
  title = 'VOIE Portal';
  showLayout = false;
  sidebarCollapsed = false;
  mobileSidebarOpen = false;
  private readonly destroy$ = new Subject<void>();

  private routesWithoutLayout = [
    '/login',
    '/register',
    '/home'
  ];

  constructor(
    private router: Router,
    private activatedRoute: ActivatedRoute,
    private authService: AuthService,
    private tokenExpiryService: TokenExpiryService,
    private themeService: ThemeService
  ) {}

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.authService.ensurePermissionsLoaded().subscribe({
        error: () => void 0
      });
    }

    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      takeUntil(this.destroy$)
    ).subscribe(() => {
      this.updateLayoutVisibility();
    });

    this.authService.authState$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.updateLayoutVisibility();
      });

    this.updateLayoutVisibility();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private updateLayoutVisibility(): void {
    const currentUrl = this.router.url;
    const path = currentUrl.split('?')[0].split('#')[0];

    if (path === '/' || currentUrl.startsWith('/#') || path === '/home') {
      this.showLayout = false;
      this.tokenExpiryService.stopMonitoring();
      return;
    }

    if (path === '/shop' && !this.authService.isAuthenticated()) {
      this.showLayout = false;
      this.tokenExpiryService.stopMonitoring();
      return;
    }

    const isRouteWithoutLayout = this.routesWithoutLayout.some(route => path === route);
    if (isRouteWithoutLayout) {
      this.showLayout = false;
      this.tokenExpiryService.stopMonitoring();
      return;
    }

    if (this.isNotFoundRoute()) {
      this.showLayout = false;
      return;
    }

    this.showLayout = true;

    if (this.authService.isAuthenticated()) {
      this.tokenExpiryService.startMonitoring();
    }
  }

  private isNotFoundRoute(): boolean {
    let route = this.activatedRoute;
    while (route.firstChild) {
      route = route.firstChild;
    }
    const componentName = route.component?.name || '';
    return componentName.includes('NotFound');
  }

  onSidebarCollapsedChange(collapsed: boolean): void {
    this.sidebarCollapsed = collapsed;
    setTimeout(() => window.dispatchEvent(new Event('resize')), 100);
    setTimeout(() => window.dispatchEvent(new Event('resize')), 310);
    setTimeout(() => window.dispatchEvent(new Event('resize')), 500);
  }

  onMobileSidebarToggle(): void {
    this.mobileSidebarOpen = !this.mobileSidebarOpen;
  }
}
