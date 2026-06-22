export interface Material {
  id: string;
  materialNo: string;
  materialName: string;
  attribute: string;
  vendor: string;
  defectReason: string;
  inboundDate: string;
  quantity: number;
  remainingQty: number;
  responsiblePerson: string;
  createdAt: number;
}

export interface Transaction {
  id: string;
  materialId: string;
  type: 'PROCESS' | 'SCRAP';
  date: string;
  quantity: number;
  method?: '返工' | '报废' | '退货'; // For PROCESS
  isReworkMeetingDone?: boolean; // For PROCESS
  isReworkMeetingRecordDone?: boolean; // For PROCESS
  isAbnormalHoursReported?: boolean; // For BOTH
  scrapReason?: string; // For SCRAP
  isSystemTicketConfirmed?: boolean; // For SCRAP
  isEmailFeedbackConfirmed?: boolean; // For SCRAP
  responsibleVendor?: string; // For BOTH
  createdAt: number;
}
