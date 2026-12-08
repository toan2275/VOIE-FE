import { Component, EventEmitter, Input, Output } from '@angular/core';

export interface ScaffoldEndpointItem {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  purpose: string;
  permission: string;
}

export interface ScaffoldFeatureItem {
  title: string;
  description: string;
  phase: string;
}

@Component({
  selector: 'app-module-scaffold',
  templateUrl: './module-scaffold.component.html',
  styleUrls: ['./module-scaffold.component.css']
})
export class ModuleScaffoldComponent {
  @Input() title = '';
  @Input() subtitle = '';
  @Input() iconClass = 'fa-solid fa-cubes';
  @Input() moduleBadge = 'MODULE SKELETON';
  @Input() backendStatus = 'Skeleton Ready';
  @Input() controllerRef = '';
  @Input() serviceRef = '';
  @Input() entityRef = '';
  @Input() endpoints: ScaffoldEndpointItem[] = [];
  @Input() features: ScaffoldFeatureItem[] = [];
  @Input() pingLoading = false;
  @Input() pingResult = '';

  @Output() testConnection = new EventEmitter<void>();

  get pingState(): 'idle' | 'loading' | 'success' | 'error' {
    if (this.pingLoading) {
      return 'loading';
    }
    if (!this.pingResult?.trim()) {
      return 'idle';
    }
    const lower = this.pingResult.toLowerCase();
    const looksLikeError =
      lower.includes('không ') ||
      lower.includes('lỗi') ||
      lower.includes('thất bại') ||
      lower.includes('hết hạn') ||
      lower.includes('quá nhanh') ||
      lower.includes('không thể');
    return looksLikeError ? 'error' : 'success';
  }

  getMethodBadgeClass(method: string): string {
    switch (method) {
      case 'GET':
        return 'badge-info';
      case 'POST':
        return 'badge-success';
      case 'PUT':
      case 'PATCH':
        return 'badge-warning';
      default:
        return 'badge-danger';
    }
  }

  getStatusBadgeClass(status: string): string {
    const normalized = (status || '').toLowerCase();
    if (normalized.includes('be ready') || normalized.includes('active')) {
      return 'badge-success';
    }
    return 'badge-draft';
  }
}
