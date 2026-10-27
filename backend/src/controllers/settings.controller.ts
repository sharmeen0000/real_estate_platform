import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { sendSuccess } from '../utils/api-response';
import { SETTINGS, SETTING_KEYS, SettingsUpdate } from '../services/site-settings';

const readAll = async (): Promise<Record<string, string>> => {
  const rows = await prisma.siteSetting.findMany({ where: { key: { in: SETTING_KEYS } }, select: { key: true, value: true } });
  return Object.fromEntries(rows.filter((r) => r.value.trim() !== '').map((r) => [r.key, r.value]));
};

/** Public: only whitelisted, non-empty settings. Nothing here is secret by construction (see SETTINGS). */
export const getPublicSettings = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    sendSuccess(res, await readAll(), 'Settings retrieved');
  } catch (err) { next(err); }
};

export const getAdminSettings = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    sendSuccess(res, { definitions: SETTINGS, values: await readAll() }, 'Settings retrieved');
  } catch (err) { next(err); }
};

export const updateSettings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const body = req.body as SettingsUpdate;
    const changed = Object.keys(body);
    await prisma.$transaction(async (tx) => {
      for (const key of changed) {
        const value = body[key] ?? '';
        if (value === '') await tx.siteSetting.deleteMany({ where: { key } });
        else await tx.siteSetting.upsert({ where: { key }, update: { value }, create: { key, value, description: SETTINGS.find((s) => s.key === key)?.label } });
      }
      // Audit which keys changed (never the content itself: it can be long or personal)
      await tx.auditLog.create({ data: { userId: req.user!.id, action: 'SETTINGS_UPDATED', entityName: 'SiteSetting', entityId: 'site', newValues: { keys: changed }, ipAddress: req.ip } });
    });
    sendSuccess(res, await readAll(), 'Settings saved');
  } catch (err) { next(err); }
};
