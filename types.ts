export interface InvoiceData {
  id: string;
  fileName: string;
  invoiceCode: string;
  invoiceNumber: string;
  date: string;
  buyerName: string;
  sellerName: string;
  totalAmount: number;
  taxAmount: number;
  category: string; // e.g., "Dining", "Travel", "Office"
  status: 'processing' | 'completed' | 'error';
  errorMessage?: string;
  rawImage?: string; // base64 for preview
}

export interface ColumnDefinition {
  id: keyof Omit<InvoiceData, 'id' | 'rawImage' | 'status' | 'errorMessage'>;
  label: string;
  visible: boolean;
  width?: string;
}

export enum ProcessingStatus {
  IDLE = 'IDLE',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
}
