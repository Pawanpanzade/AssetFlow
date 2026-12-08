import { Request, Response } from 'express';
import * as approvalService from '../services/approval.service';
import { apiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPagination, parsePagination } from '../utils/pagination';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const pagination = parsePagination(req);
  const result = await approvalService.listApprovalRequests(
    req.user!.id,
    req.user!.roleName,
    {
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      type: typeof req.query.type === 'string' ? req.query.type : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      department: typeof req.query.department === 'string' ? req.query.department : undefined,
      requester: typeof req.query.requester === 'string' ? req.query.requester : undefined,
      approver: typeof req.query.approver === 'string' ? req.query.approver : undefined,
      from: typeof req.query.from === 'string' ? req.query.from : undefined,
      to: typeof req.query.to === 'string' ? req.query.to : undefined,
    },
    pagination,
  );
  res.status(200).json(
    apiResponse('Approval requests fetched', result.items, buildPagination(pagination.page, pagination.limit, result.total)),
  );
});

export const decide = asyncHandler(async (req: Request, res: Response) => {
  const request = await approvalService.decideApproval(
    req.user!.id,
    req.user!.roleName,
    req.params.id,
    req.body.decision,
    req.body.remarks ?? '',
  );
  res.status(200).json(apiResponse('Approval decision recorded', request));
});

export const history = asyncHandler(async (req: Request, res: Response) => {
  const items = await approvalService.getApprovalHistory(req.params.id, req.user!.id, req.user!.roleName);
  res.status(200).json(apiResponse('Approval history fetched', items));
});

export const reassign = asyncHandler(async (req: Request, res: Response) => {
  const request = await approvalService.reassignApproval(
    req.user!.id,
    req.user!.roleName,
    req.params.id,
    req.body.stage,
    req.body.approverId,
    req.body.reason,
  );
  res.status(200).json(apiResponse('Approver reassigned', request));
});

export const cancel = asyncHandler(async (req: Request, res: Response) => {
  const request = await approvalService.cancelApproval(
    req.user!.id,
    req.user!.roleName,
    req.params.id,
    req.body.reason ?? '',
  );
  res.status(200).json(apiResponse('Request cancelled', request));
});

export const override = asyncHandler(async (req: Request, res: Response) => {
  const request = await approvalService.overrideApproval(
    req.user!.id,
    req.user!.roleName,
    req.params.id,
    req.body.decision,
    req.body.reason,
  );
  res.status(200).json(apiResponse('Request resolved by Admin', request));
});

export const escalate = asyncHandler(async (req: Request, res: Response) => {
  const request = await approvalService.escalateApproval(
    req.user!.id,
    req.user!.roleName,
    req.params.id,
    req.body.reason,
  );
  res.status(200).json(apiResponse('Request escalated', request));
});
