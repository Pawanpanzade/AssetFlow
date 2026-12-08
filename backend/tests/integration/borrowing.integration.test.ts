import request from 'supertest';
import app from '../../src/app';
import { AssetAllocation } from '../../src/models/AssetAllocation.model';
import { AssetBorrowing } from '../../src/models/AssetBorrowing.model';
import { ApprovalRequest } from '../../src/models/ApprovalRequest.model';
import {
  authHeader,
  clearWorkflowData,
  createWorkflowAsset,
  createWorkflowDepartment,
  createWorkflowUser,
  startWorkflowDatabase,
  stopWorkflowDatabase,
} from './workflow.testSupport';

describe('asset borrowing workflow integration', () => {
  let owner: Awaited<ReturnType<typeof createWorkflowUser>>;
  let borrower: Awaited<ReturnType<typeof createWorkflowUser>>;
  let head: Awaited<ReturnType<typeof createWorkflowUser>>;
  let manager: Awaited<ReturnType<typeof createWorkflowUser>>;
  let asset: Awaited<ReturnType<typeof createWorkflowAsset>>;

  beforeAll(async () => startWorkflowDatabase(), 60000);
  afterAll(async () => stopWorkflowDatabase());
  beforeEach(async () => {
    await clearWorkflowData();
    head = await createWorkflowUser('department_head', 'borrow-head@workflow.test');
    const department = await createWorkflowDepartment(head._id);
    owner = await createWorkflowUser('employee', 'owner@workflow.test', department._id);
    borrower = await createWorkflowUser('employee', 'borrower@workflow.test', department._id);
    manager = await createWorkflowUser('asset_manager', 'borrow-manager@workflow.test', department._id);
    asset = await createWorkflowAsset('allocated');
    const allocation = await AssetAllocation.create({
      asset: asset._id,
      employee: owner._id,
      allocatedBy: manager._id,
      status: 'active',
    });
    asset.currentAllocation = allocation._id;
    await asset.save();
  });

  it('runs owner consent, approvals, handover, and return while preserving state', async () => {
    const startDate = new Date(Date.now() + 86400000).toISOString();
    const endDate = new Date(Date.now() + 172800000).toISOString();
    const created = await request(app)
      .post('/api/v1/borrowings')
      .set(authHeader(borrower, 'employee'))
      .send({ ownerId: owner._id.toString(), assetId: asset._id.toString(), purpose: 'Project work', startDate, endDate });
    expect(created.status).toBe(201);
    const borrowingId = created.body.data._id;
    const eligible = await request(app)
      .get(`/api/v1/borrowings/eligible-assets?ownerId=${owner._id}`)
      .set(authHeader(borrower, 'employee'));
    expect(eligible.status).toBe(200);
    expect(eligible.body.data).toHaveLength(1);

    const managerDirectory = await request(app)
      .get('/api/v1/users')
      .set(authHeader(manager, 'asset_manager', ['assets:view', 'users:view_directory', 'approvals:view', 'approvals:decide']));
    expect(managerDirectory.status).toBe(200);

    const managerRoles = await request(app)
      .get('/api/v1/roles')
      .set(authHeader(manager, 'asset_manager', ['assets:view', 'users:view_directory', 'approvals:view', 'approvals:decide']));
    expect(managerRoles.status).toBe(403);

    const managerBorrowings = await request(app)
      .get('/api/v1/borrowings')
      .set(authHeader(manager, 'asset_manager', ['assets:view', 'users:view_directory', 'approvals:view', 'approvals:decide']));
    expect(managerBorrowings.status).toBe(200);
    expect(managerBorrowings.body.data.some((item: { _id: string }) => item._id === borrowingId)).toBe(true);

    const consent = await request(app)
      .patch(`/api/v1/borrowings/${borrowingId}/owner-decision`)
      .set(authHeader(owner, 'employee'))
      .send({ decision: 'approved' });
    expect(consent.status).toBe(200);
    const approval = await ApprovalRequest.findOne({ sourceId: borrowingId });
    expect(approval?.status).toBe('pending');

    await request(app).patch(`/api/v1/approvals/${approval?._id}/decision`).set(authHeader(head, 'department_head')).send({ decision: 'approved' });
    expect((await AssetBorrowing.findById(borrowingId))?.status).toBe('awaiting_manager');
    expect(approval && (await ApprovalRequest.findById(approval._id))?.currentStage).toBe('asset_manager');

    await request(app).patch(`/api/v1/approvals/${approval?._id}/decision`).set(authHeader(manager, 'asset_manager')).send({ decision: 'approved' });
    expect((await AssetBorrowing.findById(borrowingId))?.status).toBe('awaiting_handover');

    const ownerHandover = await request(app)
      .patch(`/api/v1/borrowings/${borrowingId}/handover`)
      .set(authHeader(owner, 'employee'))
      .send({ condition: 'good' });
    expect(ownerHandover.status).toBe(200);
    expect(ownerHandover.body.data.status).toBe('awaiting_handover');

    const borrowerHandover = await request(app)
      .patch(`/api/v1/borrowings/${borrowingId}/handover`)
      .set(authHeader(borrower, 'employee'))
      .send({ condition: 'good' });
    expect(borrowerHandover.status).toBe(200);
    expect(borrowerHandover.body.data.status).toBe('active');

    const borrowerReturn = await request(app)
      .patch(`/api/v1/borrowings/${borrowingId}/return`)
      .set(authHeader(borrower, 'employee'))
      .send({ condition: 'good', remarks: 'Returned in good condition' });
    expect(borrowerReturn.status).toBe(200);
    expect(borrowerReturn.body.data.status).toBe('awaiting_return_confirmation');

    const ownerReturn = await request(app)
      .patch(`/api/v1/borrowings/${borrowingId}/return`)
      .set(authHeader(owner, 'employee'))
      .send({ condition: 'good', remarks: 'Received in good condition' });
    expect(ownerReturn.status).toBe(200);
    expect(ownerReturn.body.data.status).toBe('returned');
    expect((await AssetBorrowing.findById(borrowingId))?.returnedAt).not.toBeNull();
  });

  it('rejects at owner consent and cancels a pending request', async () => {
    const dates = { startDate: new Date(Date.now() + 86400000).toISOString(), endDate: new Date(Date.now() + 172800000).toISOString() };
    const rejected = await request(app)
      .post('/api/v1/borrowings')
      .set(authHeader(borrower, 'employee'))
      .send({ ownerId: owner._id, assetId: asset._id, purpose: 'Owner rejection test', ...dates });
    expect(rejected.status).toBe(201);

    const ownerDecision = await request(app)
      .patch(`/api/v1/borrowings/${rejected.body.data._id}/owner-decision`)
      .set(authHeader(owner, 'employee'))
      .send({ decision: 'rejected', remarks: 'Asset is needed by the owner' });
    expect(ownerDecision.status).toBe(200);
    expect((await AssetBorrowing.findById(rejected.body.data._id))?.status).toBe('rejected');

    const cancelled = await request(app)
      .post('/api/v1/borrowings')
      .set(authHeader(borrower, 'employee'))
      .send({ ownerId: owner._id, assetId: asset._id, purpose: 'Cancellation test', ...dates });
    expect(cancelled.status).toBe(201);

    const cancellation = await request(app)
      .patch(`/api/v1/borrowings/${cancelled.body.data._id}/cancel`)
      .set(authHeader(borrower, 'employee'))
      .send({ reason: 'No longer needed' });
    expect(cancellation.status).toBe(200);
    expect((await AssetBorrowing.findById(cancelled.body.data._id))?.status).toBe('cancelled');
  });

  it('requires authentication and rejects overlapping borrowing requests', async () => {
    const dates = { startDate: new Date(Date.now() + 86400000).toISOString(), endDate: new Date(Date.now() + 172800000).toISOString() };
    expect((await request(app).post('/api/v1/borrowings').send({ ownerId: owner._id, assetId: asset._id, purpose: 'Missing auth', ...dates })).status).toBe(401);
    const first = await request(app).post('/api/v1/borrowings').set(authHeader(borrower, 'employee')).send({ ownerId: owner._id, assetId: asset._id, purpose: 'First', ...dates });
    expect(first.status).toBe(201);
    const overlap = await request(app).post('/api/v1/borrowings').set(authHeader(manager, 'asset_manager')).send({ ownerId: owner._id, assetId: asset._id, purpose: 'Second', ...dates });
    expect(overlap.status).toBe(409);
  });
});
