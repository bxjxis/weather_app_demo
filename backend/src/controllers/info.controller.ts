import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { buildSuccess } from '../utils/responseBuilder';

export const infoController = {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const sections = await prisma.pmAcceleratorInfo.findMany({
        where: { isPublished: true },
        orderBy: { sortOrder: 'asc' },
        select: { id: true, title: true, body: true, linkUrl: true, sortOrder: true },
      });
      res.json(buildSuccess({ sections }, req.id));
    } catch (err) {
      next(err);
    }
  },
};
