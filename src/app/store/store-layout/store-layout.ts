import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConfirmationDialogComponent } from '../../shared/confirmation-dialog/confirmation-dialog';
import { NotificationCenterComponent } from '../../shared/notification-center/notification-center';
import { StoreHeaderComponent } from '../store-header/store-header';

@Component({
  selector: 'app-store-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    StoreHeaderComponent,
    ConfirmationDialogComponent,
    NotificationCenterComponent
  ],
  templateUrl: './store-layout.html',
  styleUrl: './store-layout.css'
})
export class StoreLayoutComponent {}
