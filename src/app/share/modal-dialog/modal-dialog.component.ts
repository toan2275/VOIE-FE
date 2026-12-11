import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-modal-dialog',
  template: `
    <div *ngIf="open" class="modal-backdrop" (click)="closed.emit()">
      <div
        class="modal-dialog"
        [class.modal-dialog--sm]="size === 'sm'"
        role="dialog"
        aria-modal="true"
        (click)="$event.stopPropagation()">
        <div class="modal-header">
          <div>
            <h3 class="modal-title">{{ title }}</h3>
            <p class="modal-subtitle" *ngIf="subtitle">{{ subtitle }}</p>
          </div>
          <button type="button" class="modal-close-btn" (click)="closed.emit()" aria-label="Đóng">
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </div>

        <ng-content></ng-content>
      </div>
    </div>
  `
})
export class ModalDialogComponent {
  @Input() open = false;
  @Input() title = '';
  @Input() subtitle = '';
  @Input() size: 'md' | 'sm' = 'md';
  @Output() closed = new EventEmitter<void>();
}
