import { Prisma, Role } from '@prisma/client';

type Tx = Prisma.TransactionClient;

/** Notify every active admin/super admin, plus optional extra recipients (e.g. a listing agent). */
export const notifyStaff = async (
  tx: Tx,
  payload: { title: string; message: string; actionUrl?: string },
  extraUserIds: Array<string | null | undefined> = []
): Promise<void> => {
  const admins = await tx.user.findMany({
    where: { isActive: true, role: { in: [Role.SUPER_ADMIN, Role.ADMIN] } },
    select: { id: true },
  });
  const ids = new Set<string>(admins.map((a) => a.id));
  extraUserIds.forEach((id) => id && ids.add(id));
  if (ids.size === 0) return;
  await tx.notification.createMany({
    data: [...ids].map((recipientUserId) => ({ recipientUserId, ...payload })),
  });
};

export const makeReference = (prefix: string): string =>
  `${prefix}-${Math.floor(10000 + Math.random() * 90000)}${Math.floor(Math.random() * 10)}`;
