import request from 'supertest';
import { Types } from 'mongoose';
import app from '../../src/app';
import { ApprovalHistory } from '../../src/models/ApprovalHistory.model';
import { ApprovalRequest } from '../../src/models/ApprovalRequest.model';
import {
  authHeader,
  clearWorkflowData,
  createWorkflowDepartment,
  createWorkflowUser,
  startWorkflowDatabase,
  stopWorkflowDatabase,
} from './workflow.testSupport';

describe('approval cancellation and escalation integration', () => {
  let employee: Awaited<ReturnType<typeof createWorkflowUser>>;
  let head: Awaited<ReturnType<typeof createWorkflowUser>>;
  let admin: Awaited<ReturnType<typeof createWorkflowUser>>;

  beforeAll(async () => startWorkflowDatabase(), 60000);
  afterAll(async () => stopWorkflowDatabase());
  beforeEach(async () => {
    await clearWorkflowData();
    head = await createWorkflowUser('department_head', 'management-head@workflow.test');
    const department = await createWorkflowDepartment(head._id);
    employee = await createWorkflowUser('employee', 'management-employee@workflow.test', department._id);
    admin = await createWorkflowUser('admin', 'management-admin@workflow.test');
  });

  async function createPendingApproval() {
    return ApprovalRequest.create({
      requestNumber: `AF-REQ-${Date.now()}-${Math.random()}`,
      type: 'booking',
      sourceModel: 'ResourceBooking',
      sourceId: new Types.ObjectId(),
      requester: employee._id,
      department: employee.department,
      currentStage: 'department_head',
      stages: [
        { name: 'department_head', approver: head._id, status: 'pending', remarks: '' },
        { name: 'asset_manager', approver: null, status: 'pending', remarks: '' },
      ],
    });
  }

  it('allows the requester to cancel and preserves cancellation history', async () => {
    const approval = await createPendingApproval();
    const response = await request(app)
      .patch(`/api/v1/approvals/${approval._id}/cancel`)
      .set(authHeader(employee, 'employee'))
      .send();
    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('cancelled');
    expect((await ApprovalHistory.findOne({ request: approval._id, action: 'overridden' }))).not.toBeNull();
  });

  it('lets an admin escalate and blocks an unrelated user from viewing history', async () => {
    const approval = await createPendingApproval();
    const escalated = await request(app)
      .patch(`/api/v1/approvals/${approval._id}/escalate`)
      .set(authHeader(admin, 'admin'))
      .send({ reason: 'SLA breach requires intervention' });
    expect(escalated.status).toBe(200);
    expect(escalated.body.data.status).toBe('escalated');

    const outsider = await createWorkflowUser('employee', 'outsider@workflow.test');
    const history = await request(app)
      .get(`/api/v1/approvals/${approval._id}/history`)
      .set(authHeader(outsider, 'employee'));
    expect(history.status).toBe(403);
  });
});
