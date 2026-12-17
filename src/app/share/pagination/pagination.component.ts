import { Component, EventEmitter, Input, Output } from '@angular/core';
import {
  CATALOG_PAGE_SIZE_OPTIONS,
  DEFAULT_CATALOG_PAGE_SIZE,
  clampPage,
  computeTotalPages
} from '../../helper/catalog-utils';

@Component({
  selector: 'app-pagination',
  template: `
    <div *ngIf="totalElements > 0" class="voie-pagination">
      <span class="voie-pagination__info">
        Hiển thị <strong>{{ startItem }}–{{ endItem }}</strong> / <strong>{{ totalElements }}</strong> {{ itemLabel }}
        <span class="voie-pagination__page-summary">(Trang {{ safePage + 1 }} / {{ totalPages }})</span>
      </span>

      <div class="voie-pagination__controls">
        <label class="voie-pagination__size">
          <span>Mỗi trang</span>
          <select
            class="form-control form-control-sm voie-pagination__select"
            [ngModel]="pageSize"
            (ngModelChange)="onSizeChange($event)"
            aria-label="Số mục mỗi trang">
            <option *ngFor="let opt of pageSizeOptions" [ngValue]="opt">{{ opt }}</option>
          </select>
        </label>

        <div class="voie-pagination__pages" *ngIf="totalPages > 1">
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            [disabled]="safePage === 0"
            (click)="goTo(safePage - 1)"
            title="Trang trước"
            aria-label="Trang trước">
            &lt;&lt;
          </button>

          <ng-container *ngFor="let p of visiblePages">
            <span *ngIf="p === -1" class="voie-pagination__ellipsis">…</span>
            <button
              *ngIf="p !== -1"
              type="button"
              class="btn btn-sm voie-page-btn"
              [class.is-active]="p === safePage"
              (click)="goTo(p)">
              {{ p + 1 }}
            </button>
          </ng-container>

          <button
            type="button"
            class="btn btn-secondary btn-sm"
            [disabled]="safePage + 1 >= totalPages"
            (click)="goTo(safePage + 1)"
            title="Trang sau"
            aria-label="Trang sau">
            &gt;&gt;
          </button>
        </div>
      </div>
    </div>
  `
})
export class PaginationComponent {
  @Input() page = 0;
  @Input() pageSize = DEFAULT_CATALOG_PAGE_SIZE;
  @Input() totalElements = 0;
  @Input() pageSizeOptions: number[] = CATALOG_PAGE_SIZE_OPTIONS;
  @Input() itemLabel = 'mục';

  @Output() pageChange = new EventEmitter<number>();
  @Output() pageSizeChange = new EventEmitter<number>();

  get totalPages(): number {
    return computeTotalPages(this.totalElements, this.pageSize);
  }

  get safePage(): number {
    return clampPage(this.page, this.totalElements, this.pageSize);
  }

  get startItem(): number {
    if (this.totalElements <= 0) {
      return 0;
    }
    return this.safePage * this.pageSize + 1;
  }

  get endItem(): number {
    return Math.min(this.totalElements, (this.safePage + 1) * this.pageSize);
  }

  get visiblePages(): number[] {
    const total = this.totalPages;
    if (total <= 7) {
      return Array.from({ length: total }, (_, idx) => idx);
    }

    const current = this.safePage;
    const pages: number[] = [0];
    const windowStart = Math.max(1, current - 1);
    const windowEnd = Math.min(total - 2, current + 1);

    if (windowStart > 1) {
      pages.push(-1);
    }
    for (let i = windowStart; i <= windowEnd; i++) {
      pages.push(i);
    }
    if (windowEnd < total - 2) {
      pages.push(-1);
    }
    pages.push(total - 1);
    return pages;
  }

  goTo(targetPage: number): void {
    if (targetPage < 0 || targetPage >= this.totalPages || targetPage === this.safePage) {
      return;
    }
    this.pageChange.emit(targetPage);
  }

  onSizeChange(newSize: number | string): void {
    const parsed = Number(newSize);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed === this.pageSize) {
      return;
    }
    this.pageSizeChange.emit(parsed);
  }
}
