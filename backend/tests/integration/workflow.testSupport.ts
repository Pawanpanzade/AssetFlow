import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose, { Types } from 'mongoose';
import { SEED_ROLES } from '../../src/constants/roles';
import { Asset } from '../../src/models/Asset.model';
import { AssetAllocation } from '../../src/models/AssetAllocation.model';
import { AssetAllocationRequest } from '../../src/models/AssetAllocationRequest.model';
import { AssetBorrowing } from '../../src/models/AssetBorrowing.model';
import { ApprovalHistory } from '../../src/models/ApprovalHistory.model';
import { ApprovalRequest } from '../../src/models/ApprovalRequest.model';
import { Department } from '../../src/models/Department.model';
import { Role } from '../../src/models/Role.model';
import { User } from '../../src/models/User.model';
import { signAccessToken } from '../../src/services/token.service';

let mongoServer: MongoMemoryReplSet;

export async function startWorkflowDatabase(): Promise<void> {
  mongoServer = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
  });
  await mongoose.connect(mongoServer.getUri());
  await Role.insertMany(SEED_ROLES);
}

export async function stopWorkflowDatabase(): Promise<void> {
  await mongoose.disconnect();
  await mongoServer.stop();
}

export async function clearWorkflowData(): Promise<void> {
  await Promise.all([
    Asset.deleteMany({}),
    AssetAllocation.deleteMany({}),
    AssetAllocationRequest.deleteMany({}),
    AssetBorrowing.deleteMany({}),
    ApprovalHistory.deleteMany({}),
    ApprovalRequest.deleteMany({}),
    Department.deleteMany({}),
    User.deleteMany({}),
  ]);
}

export async function createWorkflowUser(
  roleName: 'admin' | 'asset_manager' | 'department_head' | 'employee',
  email: string,
  department?: Types.ObjectId,
) {
  const role = await Role.findOne({ name: roleName });
  if (!role) throw new Error(`Missing seed role: ${roleName}`);
  return User.create({
    firstName: roleName.replace('_', ' '),
    lastName: 'Tester',
    email,
    passwordHash: 'not-used-in-workflow-tests',
    role: role._id,
    department: department ?? null,
  });
}

export function authHeader(user: { _id: Types.ObjectId }, roleName: string, permissions: string[] = ['*']) {
  return { Authorization: `Bearer ${signAccessToken({ sub: user._id.toString(), roleId: 'test-role', roleName, permissions })}` };
}

export async function createWorkflowDepartment(head: Types.ObjectId) {
  return Department.create({
    name: 'Engineering',
    code: `ENG-${new Types.ObjectId().toString().slice(-6)}`,
    head,
  });
}

export async function createWorkflowAsset(status: 'available' | 'allocated' = 'available') {
  return Asset.create({
    assetTag: `AST-${new Types.ObjectId().toString().slice(-8)}`,
    name: 'Workflow laptop',
    category: new Types.ObjectId(),
    serialNumber: `SN-${new Types.ObjectId().toString()}`,
    status,
  });
}
