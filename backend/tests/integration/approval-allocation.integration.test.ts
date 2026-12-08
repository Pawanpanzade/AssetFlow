import request from 'supertest';
import app from '../../src/app';
import { AssetAllocation } from '../../src/models/AssetAllocation.model';
import { AssetAllocationRequest } from '../../src/models/AssetAllocationRequest.model';
import { ApprovalHistory } from '../../src/models/ApprovalHistory.model';
import { ApprovalRequest } from '../../src/models/ApprovalRequest.model';
import { Asset } from '../../src/models/Asset.model';
import {
  authHeader,
  clearWorkflowData,
  createWorkflowAsset,
  createWorkflowDepartment,
  createWorkflowUser,
  startWorkflowDatabase,
  stopWorkflowDatabase,
} from './workflow.testSupport';

describe('allocation approval workflow integration', () => {
  let employee: Awaited<ReturnType<typeof createWorkflowUser>>;
  let head: Awaited<ReturnType<typeof createWorkflowUser>>;
  let manager: Awaited<ReturnType<typeof createWorkflowUser>>;
  let asset: Awaited<ReturnType<typeof createWorkflowAsset>>;

  beforeAll(async () => startWorkflowDatabase(), 60000);
  afterAll(async () => stopWorkflowDatabase());
  beforeEach(async () => {
    await clearWorkflowData();
    head = await createWorkflowUser('department_head', 'head@workflow.test');
    const department = await createWorkflowDepartment(head._id);
    employee = await createWorkflowUser('employee', 'employee@workflow.test', department._id);
    manager = await createWorkflowUser('asset_manager', 'manager@workflow.test');
    await department.updateOne({ head: head._id });
    employee.department = department._id;
    await employee.save();
    asset = await createWorkflowAsset();
  });

  it('persists an allocation request, advances both approval stages, and allocates the asset', async () => {
    const submitted = await request(app)
      .post('/api/v1/allocations/request')
      .set(authHeader(employee, 'employee'))
      .send({ assetId: asset._id.toString(), reason: 'Need a laptop for onboarding' });

    expect(submitted.status).toBe(201);
    const requestId = submitted.body.data._id;
    const approval = await ApprovalRequest.findOne({ sourceId: requestId });
    expect(approval?.currentStage).toBe('department_head');
    expect(approval?.stages[0].approver?.toString()).toBe(head._id.toString());

    const headDecision = await request(app)
      .patch(`/api/v1/approvals/${approval?._id}/decision`)
      .set(authHeader(head, 'department_head'))
      .send({ decision: 'approved' });
    expect(headDecision.status).toBe(200);
    expect(headDecision.body.data.currentStage).toBe('asset_manager');

    const managerDecision = await request(app)
      .patch(`/api/v1/approvals/${approval?._id}/decision`)
      .set(authHeader(manager, 'asset_manager'))
      .send({ decision: 'approved' });
    expect(managerDecision.status).toBe(200);
    expect(managerDecision.body.data.status).toBe('approved');

    const storedRequest = await AssetAllocationRequest.findById(requestId);
    expect(storedRequest?.status).toBe('completed');
    expect(await AssetAllocation.countDocuments({ asset: asset._id, employee: employee._id, status: 'active' })).toBe(1);
    expect((await Asset.findById(asset._id))?.status).toBe('allocated');
    expect(await ApprovalHistory.countDocuments({ request: approval?._id })).toBe(3);
  });

  it('rejects missing credentials and prevents an unassigned employee from deciding', async () => {
    const submitted = await request(app)
      .post('/api/v1/allocations/request')
      .set(authHeader(employee, 'employee'))
      .send({ assetId: asset._id.toString() });
    const approval = await ApprovalRequest.findOne({ sourceId: submitted.body.data._id });

    expect((await request(app).get('/api/v1/approvals')).status).toBe(401);
    const unauthorized = await request(app)
      .patch(`/api/v1/approvals/${approval?._id}/decision`)
      .set(authHeader(employee, 'employee'))
      .send({ decision: 'approved' });
    expect(unauthorized.status).toBe(403);
  });
});
