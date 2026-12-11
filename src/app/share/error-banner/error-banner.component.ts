import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FieldError } from '../../dto/response/FieldError';

@Component({
  selector: 'app-error-banner',
  template: `
    <div *ngIf="message" class="voie-alert voie-alert--error" role="alert">
      <div class="voie-alert__content">
        <i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
        <div>
          <strong *ngIf="title">{{ title }}</strong>
          <p class="alert-detail-text">{{ message }}</p>
          <ul *ngIf="fieldErrors.length > 1" class="error-field-list">
            <li *ngFor="let fe of fieldErrors">{{ fe.message }}</li>
          </ul>
        </div>
      </div>
      <button *ngIf="showRetry" type="button" class="btn btn-outline btn-sm" (click)="retry.emit()">
        Thử lại
      </button>
    </div>
  `
})
export class ErrorBannerComponent {
  @Input() title = '';
  @Input() message = '';
  @Input() fieldErrors: FieldError[] = [];
  @Input() showRetry = false;
  @Output() retry = new EventEmitter<void>();
}
