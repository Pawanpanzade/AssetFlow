import { Asset } from '../models/Asset.model';
import { MaintenanceRequest } from '../models/MaintenanceRequest.model';
import { ResourceBooking } from '../models/ResourceBooking.model';
import { TransferRequest } from '../models/TransferRequest.model';
import { ApprovalRequest } from '../models/ApprovalRequest.model';
import { AssetBorrowing } from '../models/AssetBorrowing.model';
import { AssetAllocation } from '../models/AssetAllocation.model';
import { AuditDetail } from '../models/AuditDetail.model';
import PDFDocument from 'pdfkit';
import { Response } from 'express';

export interface DashboardKpis {
  totalAssets: number;
  availableAssets: number;
  allocatedAssets: number;
  maintenanceToday: number;
  activeBookings: number;
  pendingTransfers: number;
  pendingApprovals: number;
  pendingBorrowings: number;
  overdueBorrowings: number;
}

export async function getDashboardKpis(): Promise<DashboardKpis> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const [
    totalAssets,
    availableAssets,
    allocatedAssets,
    maintenanceToday,
    activeBookings,
    pendingTransfers,
    pendingApprovals,
    pendingBorrowings,
    overdueBorrowings,
  ] = await Promise.all([
    Asset.countDocuments({ isDeleted: false }),
    Asset.countDocuments({ isDeleted: false, status: 'available' }),
    Asset.countDocuments({ isDeleted: false, status: 'allocated' }),
    MaintenanceRequest.countDocuments({
      status: { $in: ['approved', 'in_progress'] },
      updatedAt: { $gte: startOfDay, $lte: endOfDay },
    }),
    ResourceBooking.countDocuments({ status: 'confirmed', endTime: { $gte: new Date() } }),
    TransferRequest.countDocuments({ status: 'pending' }),
    ApprovalRequest.countDocuments({ status: 'pending' }),
    AssetBorrowing.countDocuments({ status: { $in: ['awaiting_owner', 'awaiting_head', 'awaiting_manager', 'awaiting_handover'] } }),
    AssetBorrowing.countDocuments({ status: 'overdue' }),
  ]);

  return {
    totalAssets,
    availableAssets,
    allocatedAssets,
    maintenanceToday,
    activeBookings,
    pendingTransfers,
    pendingApprovals,
    pendingBorrowings,
    overdueBorrowings,
  };
}

export async function getAssetsByCategoryReport() {
  return Asset.aggregate([
    { $match: { isDeleted: false } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
    {
      $lookup: {
        from: 'assetcategories',
        localField: '_id',
        foreignField: '_id',
        as: 'category',
      },
    },
    { $unwind: '$category' },
    { $project: { _id: 0, category: '$category.name', count: 1 } },
  ]);
}

export async function streamPdfReport(res: Response): Promise<void> {
  const [assets, allocations, borrowings, maintenance, auditDetails] = await Promise.all([
    Asset.find({ isDeleted: false })
      .populate('category', 'name code')
      .populate('department', 'name code')
      .sort({ assetTag: 1 }),
    AssetAllocation.find({ status: 'active' })
      .populate('asset', 'assetTag name serialNumber status')
      .populate('employee', 'firstName lastName email department')
      .sort({ allocatedAt: -1 }),
    AssetBorrowing.find({ status: { $in: ['awaiting_owner', 'awaiting_head', 'awaiting_manager', 'awaiting_handover', 'active', 'awaiting_return_confirmation', 'overdue'] } })
      .populate('asset', 'assetTag name serialNumber')
      .populate('owner borrower', 'firstName lastName email')
      .sort({ endDate: 1 }),
    MaintenanceRequest.find({ status: { $in: ['requested', 'approved', 'in_progress'] } })
      .populate('asset', 'assetTag name serialNumber')
      .populate('requestedBy', 'firstName lastName email')
      .sort({ requestedAt: -1 }),
    AuditDetail.find({ verifiedStatus: { $in: ['missing', 'damaged'] } })
      .populate('asset', 'assetTag name serialNumber')
      .populate('auditor', 'firstName lastName email')
      .sort({ updatedAt: -1 }),
  ]);

  const availableCount = assets.filter((asset) => asset.status === 'available').length;
  const allocatedCount = assets.filter((asset) => asset.status === 'allocated').length;
  const maintenanceCount = assets.filter((asset) => asset.status === 'under_maintenance').length;
  const lostCount = assets.filter((asset) => asset.status === 'lost').length;

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="AssetFlow-Report-${new Date().toISOString().slice(0, 10)}.pdf"`);

  const document = new PDFDocument({
    size: 'A4',
    margin: 54,
    bufferPages: true,
    info: {
      Title: 'AssetFlow Asset and Custody Report',
      Author: 'AssetFlow',
      Subject: 'Enterprise asset inventory and custody report',
    },
  });
  document.pipe(res);

  const pageWidth = document.page.width - 108;
  const bottomLimit = document.page.height - 54;
  const generatedAt = new Date();
  let currentPage = 1;

  const drawPageHeader = () => {
    document.save();
    document.rect(0, 0, document.page.width, 34).fill('#0f172a');
    document.fillColor('#ffffff').font('Helvetica-Bold').fontSize(9).text('ASSETFLOW', 54, 12);
    document.font('Helvetica').fillColor('#94a3b8').text('ASSET AND CUSTODY REPORT', document.page.width - 230, 12, { width: 176, align: 'right' });
    document.restore();
  };

  const drawPageFooter = () => {
    const range = document.bufferedPageRange();
    for (let pageIndex = range.start; pageIndex < range.start + range.count; pageIndex += 1) {
      document.switchToPage(pageIndex);
      document.save();
      document.moveTo(54, bottomLimit).lineTo(document.page.width - 54, bottomLimit).strokeColor('#dbe3ee').lineWidth(0.7).stroke();
      document.fillColor('#64748b').font('Helvetica').fontSize(8);
      document.text('Confidential - Internal Asset Management Record', 54, bottomLimit + 12);
      document.text(`Page ${pageIndex + 1} of ${range.count}`, document.page.width - 130, bottomLimit + 12, { width: 76, align: 'right' });
      document.restore();
    }
  };

  document.on('pageAdded', () => {
    drawPageHeader();
  });
  drawPageHeader();

  const ensureRoom = (height: number) => {
    if (document.y + height > bottomLimit - 20) document.addPage();
  };

  const sectionTitle = (title: string, subtitle?: string) => {
    ensureRoom(subtitle ? 58 : 42);
    document.fillColor('#0f172a').font('Helvetica-Bold').fontSize(15).text(title);
    document.moveDown(0.15);
    if (subtitle) document.fillColor('#64748b').font('Helvetica').fontSize(8.5).text(subtitle);
    document.moveDown(0.7);
  };

  const drawTable = (
    headers: string[],
    widths: number[],
    rows: string[][],
  ) => {
    let y = document.y;
    const rowHeight = 28;

    if (rows.length === 0) {
      ensureRoom(42);
      document.rect(document.x, y, pageWidth, 32).fill('#f8fafc');
      document.fillColor('#64748b').font('Helvetica').fontSize(9).text('No records found for this section.', document.x + 12, y + 10, { width: pageWidth - 24 });
      document.moveDown(1.4);
      return;
    }

    const drawHeader = () => {
      let x = document.x;
      document.rect(x, y, pageWidth, rowHeight).fill('#1d4ed8');
      document.fillColor('#ffffff').font('Helvetica-Bold').fontSize(7.5);
      headers.forEach((header, index) => {
        document.text(header, x + 6, y + 9, { width: widths[index] - 12, ellipsis: true });
        x += widths[index];
      });
      y += rowHeight;
    };

    drawHeader();
    rows.forEach((row, rowIndex) => {
      if (y + rowHeight > bottomLimit - 20) {
        document.addPage();
        y = document.y;
        drawHeader();
      }
      let x = document.x;
      document.rect(x, y, pageWidth, rowHeight).fill(rowIndex % 2 === 0 ? '#ffffff' : '#f1f5f9');
      document.fillColor('#334155').font('Helvetica').fontSize(7.5);
      row.forEach((cell, index) => {
        document.text(cell || '-', x + 6, y + 7, { width: widths[index] - 12, height: rowHeight - 10, ellipsis: true });
        x += widths[index];
      });
      y += rowHeight;
    });
    document.y = y + 12;
  };

  document.save();
  document.rect(54, 80, pageWidth, 92).fill('#eff6ff');
  document.rect(54, 80, 7, 92).fill('#2563eb');
  document.fillColor('#0f172a').font('Helvetica-Bold').fontSize(24).text('Asset and Custody Report', 78, 106, { width: pageWidth - 48 });
  document.fillColor('#475569').font('Helvetica').fontSize(10).text('Inventory position, custody register, and operational exceptions', 78, 145, { width: pageWidth - 48 });
  document.restore();

  document.moveDown(7);
  document.fillColor('#64748b').font('Helvetica').fontSize(9).text(`Prepared by AssetFlow`);
  document.text(`Report date ${generatedAt.toLocaleDateString()} at ${generatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
  document.moveDown(2);

  document.fillColor('#0f172a').font('Helvetica-Bold').fontSize(12).text('Executive Summary');
  document.moveDown(0.6);

  const cards = [
    ['Registered assets', assets.length],
    ['Available', availableCount],
    ['Allocated', allocatedCount],
    ['Under maintenance', maintenanceCount],
  ];
  const cardWidth = (pageWidth - 30) / 4;
  let cardX = document.x;
  cards.forEach(([label, value], index) => {
    document.roundedRect(cardX, document.y, cardWidth, 64, 5).fill(index === 0 ? '#0f172a' : '#f8fafc');
    document.fillColor(index === 0 ? '#94a3b8' : '#64748b').font('Helvetica').fontSize(8).text(String(label).toUpperCase(), cardX + 10, document.y + 10, { width: cardWidth - 20 });
    document.fillColor(index === 0 ? '#ffffff' : '#0f172a').font('Helvetica-Bold').fontSize(20).text(String(value), cardX + 10, document.y + 30, { width: cardWidth - 20 });
    cardX += cardWidth + 10;
  });
  document.y += 82;

  const summaryRows: [string, number][] = [
    ['Active custody records', allocations.length],
    ['Outstanding borrowings', borrowings.length],
    ['Open maintenance requests', maintenance.length],
    ['Lost assets', lostCount],
    ['Audit exceptions', auditDetails.length],
  ];
  drawTable(['Operational indicator', 'Count'], [pageWidth * 0.78, pageWidth * 0.22], summaryRows.map(([label, count]) => [label, String(count)]));

  document.addPage();
  sectionTitle('Asset Register', 'Complete inventory of active non-deleted asset records');
  const assetRows = assets.map((asset) => {
    const category = asset.category && typeof asset.category === 'object' && 'name' in asset.category
      ? (asset.category as unknown as { name: string }).name
      : 'Unassigned';
    const department = asset.department && typeof asset.department === 'object' && 'name' in asset.department
      ? (asset.department as unknown as { name: string }).name
      : 'Not assigned';
    return [asset.assetTag, asset.name, asset.serialNumber, category, department, asset.status.replace(/_/g, ' ')];
  });
  drawTable(
    ['Asset tag', 'Asset name', 'Serial number', 'Category', 'Department', 'Status'],
    [73, 120, 90, 82, 94, 65],
    assetRows,
  );

  document.addPage();
  sectionTitle('Custodian Register', 'Current employee custody, asset identity, and allocation status');
  const allocationRows = allocations.map((allocation) => {
    const asset = allocation.asset as unknown as { assetTag?: string; name?: string; serialNumber?: string } | null;
    const employee = allocation.employee as unknown as { firstName?: string; lastName?: string; email?: string } | null;
    const custodian = `${employee?.firstName ?? ''} ${employee?.lastName ?? ''}`.trim() || 'Unassigned';
    return [asset?.assetTag ?? '-', asset?.name ?? 'Unknown asset', asset?.serialNumber ?? '-', custodian, employee?.email ?? '-', allocation.allocatedAt.toLocaleDateString()];
  });
  drawTable(
    ['Asset tag', 'Asset name', 'Serial number', 'Custodian', 'Work email', 'Allocated'],
    [70, 112, 82, 86, 120, 54],
    allocationRows,
  );

  document.addPage();
  sectionTitle('Outstanding Borrowings', 'Approved and in-progress borrowing requests requiring follow-up');
  const borrowingRows = borrowings.map((borrowing) => {
    const asset = borrowing.asset as unknown as { assetTag?: string; name?: string } | null;
    const owner = borrowing.owner as unknown as { firstName?: string; lastName?: string } | null;
    const borrower = borrowing.borrower as unknown as { firstName?: string; lastName?: string } | null;
    return [borrowing.requestNumber, asset?.assetTag ?? '-', asset?.name ?? 'Unknown asset', `${owner?.firstName ?? ''} ${owner?.lastName ?? ''}`.trim(), `${borrower?.firstName ?? ''} ${borrower?.lastName ?? ''}`.trim(), borrowing.endDate.toLocaleDateString(), borrowing.status.replace(/_/g, ' ')];
  });
  drawTable(
    ['Request', 'Asset tag', 'Asset', 'Owner', 'Borrower', 'Due date', 'Status'],
    [72, 64, 112, 70, 75, 58, 73],
    borrowingRows,
  );

  document.addPage();
  sectionTitle('Maintenance and Audit Exceptions', 'Open service work and unresolved physical verification findings');
  const maintenanceRows = maintenance.map((item) => {
    const asset = item.asset as unknown as { assetTag?: string; name?: string } | null;
    const requester = item.requestedBy as unknown as { firstName?: string; lastName?: string } | null;
    return [asset?.assetTag ?? '-', asset?.name ?? 'Unknown asset', `${requester?.firstName ?? ''} ${requester?.lastName ?? ''}`.trim(), item.status.replace(/_/g, ' '), item.requestedAt.toLocaleDateString(), item.issueDescription];
  });
  document.font('Helvetica-Bold').fontSize(10).fillColor('#334155').text('Open Maintenance Requests');
  document.moveDown(0.45);
  drawTable(
    ['Asset tag', 'Asset', 'Requested by', 'Status', 'Requested', 'Issue'],
    [64, 112, 88, 58, 62, 140],
    maintenanceRows,
  );

  ensureRoom(70);
  document.font('Helvetica-Bold').fontSize(10).fillColor('#334155').text('Audit Exceptions');
  document.moveDown(0.45);
  const auditRows = auditDetails.map((item) => {
    const asset = item.asset as unknown as { assetTag?: string; name?: string } | null;
    const auditor = item.auditor as unknown as { firstName?: string; lastName?: string } | null;
    return [asset?.assetTag ?? '-', asset?.name ?? 'Unknown asset', item.verifiedStatus, `${auditor?.firstName ?? ''} ${auditor?.lastName ?? ''}`.trim(), item.updatedAt?.toLocaleDateString?.() ?? '-', item.remarks || 'No remarks recorded'];
  });
  drawTable(
    ['Asset tag', 'Asset', 'Finding', 'Auditor', 'Updated', 'Remarks'],
    [64, 112, 64, 86, 62, 136],
    auditRows,
  );

  drawPageFooter();
  document.end();
}

export async function streamPdfReportV2(res: Response): Promise<void> {
  const [assets, allocations, borrowings, maintenance, auditDetails] = await Promise.all([
    Asset.find({ isDeleted: false }).populate('category', 'name code').populate('department', 'name code').sort({ assetTag: 1 }),
    AssetAllocation.find({ status: 'active' }).populate('asset', 'assetTag name serialNumber').populate('employee', 'firstName lastName email department').sort({ allocatedAt: -1 }),
    AssetBorrowing.find({ status: { $in: ['awaiting_owner', 'awaiting_head', 'awaiting_manager', 'awaiting_handover', 'active', 'awaiting_return_confirmation', 'overdue'] } }).populate('asset', 'assetTag name').populate('owner borrower', 'firstName lastName email').sort({ endDate: 1 }),
    MaintenanceRequest.find({ status: { $in: ['requested', 'approved', 'in_progress'] } }).populate('asset', 'assetTag name').populate('requestedBy', 'firstName lastName').sort({ requestedAt: -1 }),
    AuditDetail.find({ verifiedStatus: { $in: ['missing', 'damaged'] } }).populate('asset', 'assetTag name').populate('auditor', 'firstName lastName').sort({ updatedAt: -1 }),
  ]);

  const available = assets.filter((item) => item.status === 'available').length;
  const allocated = assets.filter((item) => item.status === 'allocated').length;
  const underMaintenance = assets.filter((item) => item.status === 'under_maintenance').length;
  const lost = assets.filter((item) => item.status === 'lost').length;
  const generated = new Date();

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="AssetFlow-Report-${generated.toISOString().slice(0, 10)}.pdf"`);

  const document = new PDFDocument({ size: 'A4', margin: 54, bufferPages: true, info: { Title: 'AssetFlow Asset and Custody Report', Author: 'AssetFlow' } });
  document.pipe(res);

  const left = 54;
  const width = 487;
  const top = 78;
  const bottom = 786;
  let y = top;

  const header = (section: string) => {
    document.save();
    document.rect(0, 0, document.page.width, 38).fill('#0f172a');
    document.fillColor('#ffffff').font('Helvetica-Bold').fontSize(9).text('ASSETFLOW', left, 14, { characterSpacing: 1 });
    document.fillColor('#94a3b8').font('Helvetica').fontSize(8).text(section.toUpperCase(), left + 260, 15, { width: width - 260, align: 'right' });
    document.restore();
  };

  const footer = () => {
    const range = document.bufferedPageRange();
    for (let index = range.start; index < range.start + range.count; index += 1) {
      document.switchToPage(index);
      document.save();
      document.moveTo(left, 806).lineTo(left + width, 806).strokeColor('#cbd5e1').lineWidth(0.6).stroke();
      document.fillColor('#64748b').font('Helvetica').fontSize(7.5);
      document.text('CONFIDENTIAL - INTERNAL ASSET MANAGEMENT RECORD', left, 815);
      document.text(`PAGE ${index + 1} OF ${range.count}`, left + 365, 815, { width: 122, align: 'right' });
      document.restore();
    }
  };

  const newPage = (title: string) => {
    document.addPage();
    y = top;
    header(title);
  };

  const section = (title: string, description: string) => {
    document.fillColor('#0f172a').font('Helvetica-Bold').fontSize(16).text(title, left, y, { width });
    y += 24;
    document.fillColor('#64748b').font('Helvetica').fontSize(8.5).text(description, left, y, { width });
    y += 28;
  };

  const table = (title: string, headers: string[], widths: number[], rows: string[][]) => {
    if (y + 54 > bottom) newPage(title);
    document.fillColor('#334155').font('Helvetica-Bold').fontSize(11).text(title, left, y, { width });
    y += 22;

    const drawHeader = () => {
      let x = left;
      document.rect(left, y, width, 24).fill('#1d4ed8');
      document.fillColor('#ffffff').font('Helvetica-Bold').fontSize(7.2);
      headers.forEach((heading, index) => {
        document.text(heading.toUpperCase(), x + 5, y + 8, { width: widths[index] - 10, height: 10, ellipsis: true });
        x += widths[index];
      });
      y += 24;
    };

    drawHeader();
    if (rows.length === 0) {
      document.rect(left, y, width, 34).fill('#f8fafc');
      document.fillColor('#64748b').font('Helvetica').fontSize(8.5).text('No records found in this category.', left + 10, y + 12, { width: width - 20 });
      y += 46;
      return;
    }

    rows.forEach((row, rowIndex) => {
      if (y + 24 > bottom) {
        newPage(title);
        y += 14;
        drawHeader();
      }
      let x = left;
      document.rect(left, y, width, 24).fill(rowIndex % 2 === 0 ? '#ffffff' : '#f1f5f9');
      document.fillColor('#334155').font('Helvetica').fontSize(7.2);
      row.forEach((value, index) => {
        document.text(value || '-', x + 5, y + 7, { width: widths[index] - 10, height: 12, ellipsis: true });
        x += widths[index];
      });
      y += 24;
    });
    y += 12;
  };

  header('Executive Summary');
  document.rect(left, 92, width, 86).fill('#eff6ff');
  document.rect(left, 92, 7, 86).fill('#2563eb');
  document.fillColor('#0f172a').font('Helvetica-Bold').fontSize(22).text('Asset and Custody Report', left + 22, 112, { width: width - 44 });
  document.fillColor('#475569').font('Helvetica').fontSize(9).text('Inventory position, employee custody, and operational exceptions', left + 22, 145, { width: width - 44 });

  y = 198;
  document.fillColor('#0f172a').font('Helvetica-Bold').fontSize(12).text('EXECUTIVE SUMMARY', left, y, { width });
  y += 22;

  const cards = [
    ['Registered assets', assets.length],
    ['Available', available],
    ['Allocated', allocated],
    ['Under maintenance', underMaintenance],
  ];
  const cardWidth = (width - 18) / 4;
  cards.forEach(([label, value], index) => {
    const cardX = left + index * (cardWidth + 6);
    document.roundedRect(cardX, y, cardWidth, 58, 4).fill(index === 0 ? '#0f172a' : '#f8fafc');
    document.roundedRect(cardX, y, cardWidth, 58, 4).strokeColor(index === 0 ? '#0f172a' : '#e2e8f0').lineWidth(0.7).stroke();
    document.fillColor(index === 0 ? '#94a3b8' : '#64748b').font('Helvetica').fontSize(7).text(String(label).toUpperCase(), cardX + 9, y + 10, { width: cardWidth - 18 });
    document.fillColor(index === 0 ? '#ffffff' : '#0f172a').font('Helvetica-Bold').fontSize(18).text(String(value), cardX + 9, y + 30, { width: cardWidth - 18 });
  });
  y += 74;

  table('Operational indicators', ['Indicator', 'Count'], [365, 122], [
    ['Active custody records', String(allocations.length)],
    ['Outstanding borrowings', String(borrowings.length)],
    ['Open maintenance requests', String(maintenance.length)],
    ['Lost assets', String(lost)],
    ['Audit exceptions', String(auditDetails.length)],
  ]);

  document.fillColor('#64748b').font('Helvetica').fontSize(8).text(`Prepared ${generated.toLocaleDateString()} at ${generated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, left, 720, { width });

  newPage('Asset Register');
  section('Asset Register', 'Complete inventory of all active, non-deleted assets');
  table('Inventory detail', ['Tag', 'Asset name', 'Serial number', 'Category', 'Department', 'Status'], [65, 120, 88, 76, 74, 64], assets.map((asset) => {
    const category = asset.category && typeof asset.category === 'object' && 'name' in asset.category ? (asset.category as unknown as { name: string }).name : 'Unassigned';
    const department = asset.department && typeof asset.department === 'object' && 'name' in asset.department ? (asset.department as unknown as { name: string }).name : 'Not assigned';
    return [asset.assetTag, asset.name, asset.serialNumber, category, department, asset.status.replace(/_/g, ' ')];
  }));

  newPage('Custodian Register');
  section('Custodian Register', 'Current employee custody and allocation records');
  table('Current allocations', ['Asset tag', 'Asset name', 'Serial number', 'Custodian', 'Work email', 'Allocated'], [62, 112, 82, 82, 104, 45], allocations.map((allocation) => {
    const asset = allocation.asset as unknown as { assetTag?: string; name?: string; serialNumber?: string } | null;
    const employee = allocation.employee as unknown as { firstName?: string; lastName?: string; email?: string } | null;
    return [asset?.assetTag ?? '-', asset?.name ?? 'Unknown asset', asset?.serialNumber ?? '-', `${employee?.firstName ?? ''} ${employee?.lastName ?? ''}`.trim() || 'Unassigned', employee?.email ?? '-', allocation.allocatedAt.toLocaleDateString()];
  }));

  newPage('Outstanding Borrowings');
  section('Outstanding Borrowings', 'Requests requiring handover, custody, or return follow-up');
  table('Borrowing register', ['Request', 'Asset tag', 'Asset', 'Owner', 'Borrower', 'Due', 'Status'], [70, 58, 104, 72, 72, 50, 61], borrowings.map((borrowing) => {
    const asset = borrowing.asset as unknown as { assetTag?: string; name?: string } | null;
    const owner = borrowing.owner as unknown as { firstName?: string; lastName?: string } | null;
    const borrower = borrowing.borrower as unknown as { firstName?: string; lastName?: string } | null;
    return [borrowing.requestNumber, asset?.assetTag ?? '-', asset?.name ?? 'Unknown asset', `${owner?.firstName ?? ''} ${owner?.lastName ?? ''}`.trim(), `${borrower?.firstName ?? ''} ${borrower?.lastName ?? ''}`.trim(), borrowing.endDate.toLocaleDateString(), borrowing.status.replace(/_/g, ' ')];
  }));

  newPage('Maintenance and Audit');
  section('Maintenance and Audit Exceptions', 'Open service requests and unresolved audit findings');
  table('Open maintenance requests', ['Asset tag', 'Asset', 'Requested by', 'Status', 'Requested', 'Issue'], [64, 112, 88, 58, 62, 103], maintenance.map((item) => {
    const asset = item.asset as unknown as { assetTag?: string; name?: string } | null;
    const requester = item.requestedBy as unknown as { firstName?: string; lastName?: string } | null;
    return [asset?.assetTag ?? '-', asset?.name ?? 'Unknown asset', `${requester?.firstName ?? ''} ${requester?.lastName ?? ''}`.trim(), item.status.replace(/_/g, ' '), item.requestedAt.toLocaleDateString(), item.issueDescription];
  }));
  table('Audit exceptions', ['Asset tag', 'Asset', 'Finding', 'Auditor', 'Updated', 'Remarks'], [64, 112, 64, 86, 62, 99], auditDetails.map((item) => {
    const asset = item.asset as unknown as { assetTag?: string; name?: string } | null;
    const auditor = item.auditor as unknown as { firstName?: string; lastName?: string } | null;
    return [asset?.assetTag ?? '-', asset?.name ?? 'Unknown asset', item.verifiedStatus, `${auditor?.firstName ?? ''} ${auditor?.lastName ?? ''}`.trim(), item.updatedAt?.toLocaleDateString?.() ?? '-', item.remarks || 'No remarks recorded'];
  }));

  footer();
  document.end();
}

export async function getAssetsByStatusReport() {
  return Asset.aggregate([
    { $match: { isDeleted: false } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
    { $project: { _id: 0, status: '$_id', count: 1 } },
  ]);
}
