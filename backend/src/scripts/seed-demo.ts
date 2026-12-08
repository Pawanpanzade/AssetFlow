import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import mongoose, { Types } from 'mongoose';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { ROLE_NAMES, SEED_ROLES } from '../constants/roles';
import { ActivityLog } from '../models/ActivityLog.model';
import { ApprovalHistory } from '../models/ApprovalHistory.model';
import { ApprovalRequest } from '../models/ApprovalRequest.model';
import { Asset, IAsset } from '../models/Asset.model';
import { AssetAllocation, IAssetAllocation } from '../models/AssetAllocation.model';
import { AssetAllocationRequest } from '../models/AssetAllocationRequest.model';
import { AssetBorrowing } from '../models/AssetBorrowing.model';
import { AssetCategory } from '../models/AssetCategory.model';
import { AssetReturn } from '../models/AssetReturn.model';
import { AuditCycle } from '../models/AuditCycle.model';
import { AuditDetail } from '../models/AuditDetail.model';
import { Department } from '../models/Department.model';
import { EmailOutbox } from '../models/EmailOutbox.model';
import { MaintenanceRequest } from '../models/MaintenanceRequest.model';
import { Notification } from '../models/Notification.model';
import { Resource } from '../models/Resource.model';
import { ResourceBooking } from '../models/ResourceBooking.model';
import { Role } from '../models/Role.model';
import { TransferRequest } from '../models/TransferRequest.model';
import { User } from '../models/User.model';

dotenv.config();

const ADMIN_PASSWORD = 'Admin@123';
const ACCOUNT_PASSWORD = 'Pass@123';

async function seedRoles(): Promise<Map<string, Types.ObjectId>> {
  const roleIds = new Map<string, Types.ObjectId>();
  for (const seedRole of SEED_ROLES) {
    const role = await Role.findOneAndUpdate(
      { name: seedRole.name },
      { $set: { ...seedRole, isSystemRole: true } },
      { upsert: true, new: true },
    );
    roleIds.set(seedRole.name, role._id);
  }
  return roleIds;
}

async function createUser(
  email: string,
  firstName: string,
  lastName: string,
  role: Types.ObjectId,
  department: Types.ObjectId | null,
  passwordHash: string,
) {
  return User.create({
    firstName,
    lastName,
    email,
    passwordHash,
    role,
    department,
    isActive: true,
    status: 'active',
    isDeleted: false,
  });
}

async function main(): Promise<void> {
  await mongoose.connect(env.mongoUri);

  await Promise.all([
    ActivityLog.deleteMany({}),
    ApprovalHistory.deleteMany({}),
    ApprovalRequest.deleteMany({}),
    Asset.deleteMany({}),
    AssetAllocation.deleteMany({}),
    AssetAllocationRequest.deleteMany({}),
    AssetBorrowing.deleteMany({}),
    AssetCategory.deleteMany({}),
    AssetReturn.deleteMany({}),
    AuditCycle.deleteMany({}),
    AuditDetail.deleteMany({}),
    Department.deleteMany({}),
    EmailOutbox.deleteMany({}),
    MaintenanceRequest.deleteMany({}),
    Notification.deleteMany({}),
    Resource.deleteMany({}),
    ResourceBooking.deleteMany({}),
    TransferRequest.deleteMany({}),
    User.deleteMany({}),
  ]);
  await mongoose.connection.db?.collection('counters').deleteMany({});

  const roles = await seedRoles();
  const adminRole = roles.get(ROLE_NAMES.ADMIN);
  const managerRole = roles.get(ROLE_NAMES.ASSET_MANAGER);
  const headRole = roles.get(ROLE_NAMES.DEPARTMENT_HEAD);
  const employeeRole = roles.get(ROLE_NAMES.EMPLOYEE);
  if (!adminRole || !managerRole || !headRole || !employeeRole) {
    throw new Error('Required roles are missing');
  }

  const adminPasswordHash = await bcrypt.hash(ADMIN_PASSWORD, env.bcryptSaltRounds);
  const accountPasswordHash = await bcrypt.hash(ACCOUNT_PASSWORD, env.bcryptSaltRounds);

  const engineering = await Department.create({ code: 'ENG', name: 'Engineering', description: 'Product engineering and infrastructure', status: 'active', isDeleted: false });
  const finance = await Department.create({ code: 'FIN', name: 'Finance', description: 'Financial planning and accounting', status: 'active', isDeleted: false });
  const operations = await Department.create({ code: 'OPS', name: 'Operations', description: 'Business operations and administration', status: 'active', isDeleted: false });
  const marketing = await Department.create({ code: 'MKT', name: 'Marketing', description: 'Brand, communications and demand generation', status: 'active', isDeleted: false });

  const admin = await createUser('admin@assetflow.local', 'Arvind', 'Mehta', adminRole, null, adminPasswordHash);
  const manager = await createUser('asset.manager@assetflow.local', 'Ishaan', 'Malhotra', managerRole, operations._id, accountPasswordHash);
  const engHead = await createUser('priya.sharma@assetflow.local', 'Priya', 'Sharma', headRole, engineering._id, accountPasswordHash);
  const finHead = await createUser('vikram.singh@assetflow.local', 'Vikram', 'Singh', headRole, finance._id, accountPasswordHash);
  const opsHead = await createUser('meera.joshi@assetflow.local', 'Meera', 'Joshi', headRole, operations._id, accountPasswordHash);
  const mktHead = await createUser('kavya.reddy@assetflow.local', 'Kavya', 'Reddy', headRole, marketing._id, accountPasswordHash);

  const rahul = await createUser('rahul.verma@assetflow.local', 'Rahul', 'Verma', employeeRole, engineering._id, accountPasswordHash);
  const neha = await createUser('neha.kapoor@assetflow.local', 'Neha', 'Kapoor', employeeRole, engineering._id, accountPasswordHash);
  const arjun = await createUser('arjun.nair@assetflow.local', 'Arjun', 'Nair', employeeRole, engineering._id, accountPasswordHash);
  const ananya = await createUser('ananya.iyer@assetflow.local', 'Ananya', 'Iyer', employeeRole, finance._id, accountPasswordHash);
  const rohan = await createUser('rohan.das@assetflow.local', 'Rohan', 'Das', employeeRole, operations._id, accountPasswordHash);
  const sara = await createUser('sara.khan@assetflow.local', 'Sara', 'Khan', employeeRole, operations._id, accountPasswordHash);
  const dev = await createUser('dev.patel@assetflow.local', 'Dev', 'Patel', employeeRole, marketing._id, accountPasswordHash);

  await Department.updateMany({ code: 'ENG' }, { $set: { head: engHead._id } });
  await Department.updateMany({ code: 'FIN' }, { $set: { head: finHead._id } });
  await Department.updateMany({ code: 'OPS' }, { $set: { head: opsHead._id } });
  await Department.updateMany({ code: 'MKT' }, { $set: { head: mktHead._id } });

  const laptops = await AssetCategory.create({ code: 'LAPTOP', name: 'Laptop Computers', description: 'Portable workstation and executive laptops', status: 'active', isDeleted: false });
  const desktops = await AssetCategory.create({ code: 'DESKTOP', name: 'Desktop Computers', description: 'Fixed workstation and desktop systems', status: 'active', isDeleted: false });
  const monitors = await AssetCategory.create({ code: 'MONITOR', name: 'Monitors', description: 'Professional displays and docks', status: 'active', isDeleted: false });
  const networking = await AssetCategory.create({ code: 'NETWORK', name: 'Networking Equipment', description: 'Routers, switches and access devices', status: 'active', isDeleted: false });
  const mobile = await AssetCategory.create({ code: 'MOBILE', name: 'Mobile Devices', description: 'Managed phones and tablets', status: 'active', isDeleted: false });
  const peripherals = await AssetCategory.create({ code: 'PERIPHERAL', name: 'Peripherals', description: 'Keyboards, mice, webcams and headsets', status: 'active', isDeleted: false });

  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const assetSpecs = [
    ['Lenovo ThinkPad T14 Gen 5', laptops, engineering, 'CNFQ82T0', 'allocated', 118500],
    ['Apple MacBook Pro 14-inch', laptops, engineering, 'FVFXP74H2M', 'allocated', 239900],
    ['Dell Latitude 7450', laptops, finance, '4X7R9G3', 'allocated', 126000],
    ['HP EliteBook 840 G10', laptops, operations, '5CG4211XKP', 'allocated', 119500],
    ['Lenovo ThinkPad E14 Gen 6', laptops, marketing, 'PF4N8R2Q', 'allocated', 72800],
    ['Apple MacBook Air M3', laptops, engineering, 'FVFXH2A7QM', 'available', 134900],
    ['Dell Precision 3581', laptops, engineering, '8N3KXK3', 'available', 165000],
    ['HP ProDesk 400 G9', desktops, operations, '1K9QRT2', 'allocated', 68400],
    ['Dell OptiPlex 7010 Tower', desktops, finance, 'BMX7Y43', 'allocated', 76000],
    ['Dell UltraSharp U2723QE', monitors, engineering, 'CN-0YH4C', 'allocated', 52900],
    ['LG UltraWide 34WN780', monitors, marketing, '204NTYV4', 'available', 48500],
    ['Samsung ViewFinity S7 27-inch', monitors, finance, 'S7VC27A3', 'available', 31200],
    ['Cisco Catalyst 9200 Switch', networking, engineering, 'FCW2810L0KQ', 'allocated', 185000],
    ['Ubiquiti UniFi 6 Access Point', networking, operations, 'FC8A0D1C42D7', 'available', 24800],
    ['Apple iPhone 15 Pro', mobile, operations, '35FGD83LW2', 'allocated', 134900],
    ['Samsung Galaxy S24', mobile, finance, 'R58Y30AB12', 'allocated', 79999],
    ['Logitech MX Keys S Keyboard', peripherals, engineering, '2429GD12', 'available', 11995],
    ['Jabra Evolve2 65 Headset', peripherals, marketing, '7D2F1A0C', 'under_maintenance', 16999],
    ['Dell Dock WD22TB4', peripherals, engineering, 'CN-06K3Q', 'allocated', 31999],
    ['Microsoft Surface Laptop 6', laptops, engineering, 'Z1BXH001', 'retired', 148500],
  ] as const;

  const assets: IAsset[] = [];
  for (let index = 0; index < assetSpecs.length; index += 1) {
    const [name, category, department, serial, status, cost] = assetSpecs[index];
    assets.push(await Asset.create({
      assetTag: `AF-2026-${String(index + 1).padStart(4, '0')}`,
      name,
      serialNumber: `SN-${String(index + 1).padStart(6, '0')}`,
      category: category._id,
      department: department._id,
      description: `${name} assigned for organizational operations`,
      purchaseDate: new Date(now - (280 - index * 12) * day),
      purchaseCost: cost,
      warrantyExpiryDate: new Date(now + (540 - index * 8) * day),
      status,
      currentAllocation: null,
      qrCodeDataUrl: null,
      isDeleted: false,
      createdBy: admin._id,
      updatedBy: admin._id,
    }));
  }

  const allocationPairs = [
    [assets[0], rahul, 'Primary engineering workstation'],
    [assets[1], neha, 'Product development workstation'],
    [assets[2], ananya, 'Finance reporting workstation'],
    [assets[3], rohan, 'Operations coordination workstation'],
    [assets[4], dev, 'Campaign and design workstation'],
    [assets[7], sara, 'Operations desktop workstation'],
    [assets[8], ananya, 'Finance backup workstation'],
    [assets[9], arjun, 'Dual-display development workstation'],
    [assets[12], engHead, 'Engineering network operations'],
    [assets[14], rohan, 'Mobile operations device'],
    [assets[15], ananya, 'Finance mobile device'],
    [assets[18], neha, 'Docking station for primary workstation'],
  ] as const;

  const allocations: IAssetAllocation[] = [];
  for (const [asset, employee, notes] of allocationPairs) {
    const allocation = await AssetAllocation.create({
      asset: asset._id,
      employee: employee._id,
      allocatedBy: manager._id,
      allocatedAt: new Date(now - 45 * day),
      returnedAt: null,
      status: 'active',
      notes,
    });
    allocations.push(allocation);
    await Asset.updateOne({ _id: asset._id }, { $set: { currentAllocation: allocation._id, status: 'allocated' } });
  }

  const borrowingCases: Array<{ asset: typeof assets[number]; owner: typeof rahul; borrower: typeof neha; purpose: string; status: 'awaiting_owner' | 'awaiting_head' | 'awaiting_manager' | 'awaiting_handover' | 'active' | 'awaiting_return_confirmation' | 'overdue' | 'returned'; start: number; end: number }> = [
    { asset: assets[5], owner: rahul, borrower: neha, purpose: 'Client prototype review and conference presentation', status: 'awaiting_owner', start: 2, end: 9 },
    { asset: assets[9], owner: arjun, borrower: dev, purpose: 'Cross-team design and usability testing session', status: 'awaiting_head', start: 1, end: 6 },
    { asset: assets[10], owner: dev, borrower: sara, purpose: 'Monthly operations review presentation', status: 'awaiting_manager', start: 3, end: 10 },
    { asset: assets[11], owner: ananya, borrower: rohan, purpose: 'Budget workshop and quarterly reporting', status: 'awaiting_handover', start: 1, end: 8 },
    { asset: assets[3], owner: rohan, borrower: rahul, purpose: 'On-site infrastructure migration support', status: 'active', start: -2, end: 5 },
    { asset: assets[4], owner: dev, borrower: neha, purpose: 'Marketing analytics sprint', status: 'awaiting_return_confirmation', start: -8, end: -1 },
    { asset: assets[6], owner: neha, borrower: arjun, purpose: 'Performance testing and load simulation', status: 'overdue', start: -12, end: -3 },
    { asset: assets[16], owner: rahul, borrower: ananya, purpose: 'Interdepartment workshop', status: 'returned', start: -20, end: -13 },
  ];

  for (let index = 0; index < borrowingCases.length; index += 1) {
    const item = borrowingCases[index];
    const isHandover = ['awaiting_handover', 'active', 'awaiting_return_confirmation', 'overdue'].includes(item.status);
    const isApproved = ['awaiting_handover', 'active', 'awaiting_return_confirmation', 'overdue', 'returned'].includes(item.status);
    const borrowing = await AssetBorrowing.create({
      requestNumber: `BOR-2026-${String(index + 1).padStart(4, '0')}`,
      asset: item.asset._id,
      owner: item.owner._id,
      borrower: item.borrower._id,
      purpose: item.purpose,
      remarks: 'Approved for official organizational use',
      startDate: new Date(now + item.start * day),
      endDate: new Date(now + item.end * day),
      status: item.status,
      ownerDecision: isApproved ? 'approved' : 'pending',
      ownerRemarks: isApproved ? 'Ownership consent recorded' : '',
      handoverAt: isHandover ? new Date(now - 1 * day) : null,
      handoverConfirmedByOwner: isHandover,
      handoverConfirmedByBorrower: isHandover,
      returnedAt: item.status === 'returned' ? new Date(now - 12 * day) : null,
      returnConfirmedByOwner: item.status === 'returned',
      returnConfirmedByBorrower: item.status === 'returned',
      handoverCondition: isHandover ? 'good' : null,
      returnCondition: item.status === 'returned' ? 'good' : null,
      returnRemarks: item.status === 'returned' ? 'Returned in good working condition' : '',
      overdueNotified: item.status === 'overdue',
    });

    let currentStage: 'department_head' | 'asset_manager' | 'complete' | null = 'department_head';
    let approvalStatus: 'pending' | 'approved' | 'rejected' = 'pending';
    if (item.status === 'awaiting_manager') {
      currentStage = 'asset_manager';
    } else if (isApproved) {
      currentStage = 'complete';
      approvalStatus = 'approved';
    }

    const borrowerDepartment = await Department.findById(item.borrower.department);
    const head = await User.findOne({ role: headRole, department: item.borrower.department });
    const approval = await ApprovalRequest.create({
      requestNumber: `APR-2026-${String(index + 1).padStart(4, '0')}`,
      type: 'borrowing',
      sourceModel: 'AssetBorrowing',
      sourceId: borrowing._id,
      requester: item.borrower._id,
      department: borrowerDepartment?._id ?? null,
      status: approvalStatus,
      currentStage,
      stages: [
        { name: 'department_head', approver: head?._id ?? engHead._id, status: isApproved || item.status === 'awaiting_manager' ? 'approved' : 'pending', remarks: isApproved || item.status === 'awaiting_manager' ? 'Request approved by department head' : '', decidedAt: isApproved || item.status === 'awaiting_manager' ? new Date(now - 2 * day) : null, assignedAt: new Date(now - 3 * day) },
        { name: 'asset_manager', approver: manager._id, status: isApproved ? 'approved' : 'pending', remarks: isApproved ? 'Custody request approved' : '', decidedAt: isApproved ? new Date(now - 1 * day) : null, assignedAt: isApproved || item.status === 'awaiting_manager' ? new Date(now - 2 * day) : null },
      ],
    });
    await ApprovalHistory.create({ request: approval._id, requestType: 'borrowing', stage: null, action: 'submitted', actor: item.borrower._id, approver: null, previousStatus: null, newStatus: 'pending', remarks: 'Borrowing request submitted', metadata: {}, createdAt: new Date(now - 3 * day) });
  }

  await MaintenanceRequest.create({
    asset: assets[17]._id,
    requestedBy: dev._id,
    approvedBy: manager._id,
    assignedTechnician: 'Northstar IT Support',
    issueDescription: 'Intermittent headset microphone audio fault',
    status: 'in_progress',
    resolutionNotes: 'Replacement microphone module ordered',
    requestedAt: new Date(now - 4 * day),
  });

  await TransferRequest.create({
    asset: assets[10]._id,
    fromEmployee: dev._id,
    toEmployee: neha._id,
    requestedBy: dev._id,
    approvedBy: manager._id,
    status: 'pending',
    reason: 'Neha will cover the design review workstation for the next project cycle',
    decisionNotes: '',
    requestedAt: new Date(now - 1 * day),
  });

  await AssetAllocationRequest.create({
    asset: assets[5]._id,
    employee: arjun._id,
    reason: 'Dedicated laptop required for the mobile application delivery sprint',
    status: 'pending',
  });

  await AssetReturn.create({
    asset: assets[7]._id,
    employee: sara._id,
    allocation: allocations[6]._id,
    requestedBy: sara._id,
    approvedBy: null,
    status: 'pending',
    reason: 'Employee is moving to a laptop-based workstation',
    condition: null,
    requestedAt: new Date(now - 2 * day),
  });

  const auditCycle = await AuditCycle.create({
    name: 'FY2026 Q4 Physical Asset Audit',
    startDate: new Date(now - 7 * day),
    endDate: new Date(now + 14 * day),
    status: 'in_progress',
    createdBy: admin._id,
    updatedBy: admin._id,
  });
  for (let index = 0; index < assets.length; index += 2) {
    await AuditDetail.create({
      auditCycle: auditCycle._id,
      asset: assets[index]._id,
      auditor: manager._id,
      verifiedStatus: index === 12 ? 'damaged' : index === 19 ? 'missing' : 'pending',
      remarks: index === 12 ? 'Switch enclosure has minor cosmetic damage' : index === 19 ? 'Retired unit removed from physical inventory' : '',
      verifiedAt: index === 12 || index === 19 ? new Date(now - 1 * day) : null,
    });
  }

  const counters = mongoose.connection.db?.collection<{ _id: string; seq: number }>('counters');
  await counters?.updateOne({ _id: 'asset_tag' }, { $set: { seq: 20 } }, { upsert: true });
  await counters?.updateOne({ _id: 'asset_serial' }, { $set: { seq: 20 } }, { upsert: true });

  logger.info('Corporate demonstration data restored', {
    adminPassword: ADMIN_PASSWORD,
    accountPassword: ACCOUNT_PASSWORD,
    accounts: {
      admin: 'admin@assetflow.local',
      assetManager: 'asset.manager@assetflow.local',
      departmentHeads: ['priya.sharma@assetflow.local', 'vikram.singh@assetflow.local', 'meera.joshi@assetflow.local', 'kavya.reddy@assetflow.local'],
    },
    counts: { departments: 4, users: 12, assets: assets.length, allocations: allocations.length, borrowingRequests: borrowingCases.length },
  });
  await mongoose.disconnect();
}

main().catch(async (error) => {
  logger.error('Corporate data reset failed', { error: error instanceof Error ? error.message : error });
  await mongoose.disconnect();
  process.exit(1);
});
