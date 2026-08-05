import { Readable } from 'stream';
import csvParser from 'csv-parser';
import { Request, Response } from 'express';
import { AssetCategory } from '../models/AssetCategory.model';
import { CsvImportHistory } from '../models/CsvImportHistory.model';
import * as assetService from '../services/asset.service';
import { ApiError } from '../utils/ApiError';
import { apiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPagination, parsePagination } from '../utils/pagination';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const pagination = parsePagination(req);
  const { items, total } = await assetService.listAssets(
    {
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
      department: typeof req.query.department === 'string' ? req.query.department : undefined,
    },
    pagination,
  );
  res
    .status(200)
    .json(apiResponse('Assets fetched', items, buildPagination(pagination.page, pagination.limit, total)));
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  const asset = await assetService.getAsset(req.params.id);
  res.status(200).json(apiResponse('Asset fetched', asset));
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const asset = await assetService.createAsset(req.user!.id, req.body);
  res.status(201).json(apiResponse('Asset created', asset));
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const asset = await assetService.updateAsset(req.user!.id, req.params.id, req.body);
  res.status(200).json(apiResponse('Asset updated', asset));
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await assetService.deleteAsset(req.params.id);
  res.status(200).json(apiResponse('Asset deleted'));
});

export const downloadCsvTemplate = asyncHandler(async (_req: Request, res: Response) => {
  const header = 'name,categoryCode,serialNumber,description,purchaseCost\n';
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="asset_import_template.csv"');
  res.status(200).send(header);
});

export const bulkImport = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw ApiError.badRequest('CSV file is required');
  }

  const rows: assetService.CsvAssetRow[] = await new Promise((resolve, reject) => {
    const parsed: assetService.CsvAssetRow[] = [];
    Readable.from(req.file!.buffer)
      .pipe(csvParser())
      .on('data', (row) => parsed.push(row))
      .on('end', () => resolve(parsed))
      .on('error', reject);
  });

  const categories = await AssetCategory.find({ isDeleted: false });
  const categoryCodeToId = new Map(categories.map((c) => [c.code, c._id.toString()]));

  const result = await assetService.bulkImportAssets(req.user!.id, rows, categoryCodeToId);

  await CsvImportHistory.create({
    fileName: req.file.originalname,
    importedBy: req.user!.id,
    totalRows: result.totalRows,
    successCount: result.successCount,
    failedCount: result.failedCount,
    importErrors: result.errors,
  });

  res.status(200).json(apiResponse('CSV import completed', result));
});
