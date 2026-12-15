import { Component, input } from '@angular/core';
import { ProgressSpinner } from 'primeng/progressspinner';

@Component({
  selector: 'app-loading-indicator',
  standalone: true,
  imports: [ProgressSpinner],
  template: `
    <div class="loading-indicator" role="status" aria-live="polite">
      <p-progressspinner strokeWidth="4" />
      <span>{{ label() }}</span>
    </div>
  `,
  styles: `
    .loading-indicator {
      display: grid;
      justify-items: center;
      gap: 0.75rem;
      padding: 2rem;
      color: #64748b;
      font-size: 0.9rem;
    }

    :host ::ng-deep .p-progressspinner {
      width: 2.25rem;
      height: 2.25rem;
    }
  `
})
export class LoadingIndicatorComponent {
  readonly label = input('Cargando...');
}
