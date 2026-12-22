import { Component } from '@angular/core';

@Component({
  selector: 'app-page-container',
  standalone: true,
  template: '<div class="page-container"><ng-content /></div>',
  styleUrl: './page-container.css'
})
export class PageContainerComponent {}
