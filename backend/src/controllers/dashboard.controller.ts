import { Request, Response } from 'express';
import * as dashboardService from '../services/dashboard.service';
import { apiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const kpis = asyncHandler(async (_req: Request, res: Response) => {
  const data = await dashboardService.getDashboardKpis();
  res.status(200).json(apiResponse('Dashboard KPIs fetched', data));
});

export const reportsByCategory = asyncHandler(async (_req: Request, res: Response) => {
  const data = await dashboardService.getAssetsByCategoryReport();
  res.status(200).json(apiResponse('Report fetched', data));
});

export const downloadPdfReport = asyncHandler(async (_req: Request, res: Response) => {
  await dashboardService.streamPdfReportV2(res);
});

export const reportsByStatus = asyncHandler(async (_req: Request, res: Response) => {
  const data = await dashboardService.getAssetsByStatusReport();
  res.status(200).json(apiResponse('Report fetched', data));
});
