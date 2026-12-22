import { DatePipe } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { Receipt } from '../../core/models/receipt.models';
import { PenCurrencyPipe } from '../../shared/pen-currency.pipe';

@Component({
  selector: 'app-receipt-detail-dialog',
  standalone: true,
  imports: [DatePipe, PenCurrencyPipe, ButtonModule],
  templateUrl: './receipt-detail-dialog.html',
  styleUrl: './receipt-detail-dialog.css'
})
export class ReceiptDetailDialogComponent {
  @Input({ required: true }) receipt!: Receipt;
  @Input({ required: true }) orderCode = '';
  @Input() pdfLoading = false;
  @Input() actionsDisabled = false;

  @Output() openPdfRequested = new EventEmitter<Receipt>();
  @Output() downloadPdfRequested = new EventEmitter<Receipt>();
}
