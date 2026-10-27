import { Request, Response, NextFunction } from 'express';
import { Prisma, Role, LeadStatus, ActivityType, AppointmentStatus, PublicationStatus, AvailabilityStatus } from '@prisma/client';
import { prisma } from '../config/database';
import { sendSuccess, AppError } from '../utils/api-response';
import { notifyStaff } from '../services/notification.service';
import { sendAppointmentUpdate } from '../services/mailer.service';

const isAdminRole = (role: Role): boolean => role === Role.ADMIN || role === Role.SUPER_ADMIN;

const leadSelect = {
  id: true,
  referenceCode: true,
  fullName: true,
  email: true,
  phone: true,
  message: true,
  status: true,
  priority: true,
  source: true,
  lostReason: true,
  nextFollowUpDate: true,
  createdAt: true,
  updatedAt: true,
  property: { select: { id: true, title: true, slug: true, referenceCode: true } },
  assignedAgent: { select: { id: true, fullName: true } },
} satisfies Prisma.LeadSelect;

/** Agents can only see/modify leads assigned to them (prevents IDOR). */
const loadLead = async (req: Request, id: string) => {
  const lead = await prisma.lead.findUnique({ where: { id }, select: { id: true, assignedAgentId: true, status: true, fullName: true } });
  if (!lead) throw new AppError('Lead not found', 404, 'RESOURCE_NOT_FOUND');
  if (!isAdminRole(req.user!.role) && lead.assignedAgentId !== req.user!.id) {
    throw new AppError('You do not have access to this lead', 403, 'FORBIDDEN');
  }
  return lead;
};

export const listLeads = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { search, status, assignedAgentId, page, limit } = req.query as unknown as { search?: string; status?: LeadStatus; assignedAgentId?: string; page: number; limit: number };
    const where: Prisma.LeadWhereInput = {};
    if (!isAdminRole(req.user!.role)) where.assignedAgentId = req.user!.id;
    else if (assignedAgentId) where.assignedAgentId = assignedAgentId;
    if (status) where.status = status;
    if (search) where.OR = [{ fullName: { contains: search } }, { email: { contains: search } }, { phone: { contains: search } }, { referenceCode: { contains: search } }];
    const [total, rows] = await Promise.all([
      prisma.lead.count({ where }),
      prisma.lead.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit, select: leadSelect }),
    ]);
    const totalPages = Math.ceil(total / limit);
    sendSuccess(res, rows, 'Leads retrieved', 200, { page, limit, total, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 });
  } catch (err) {
    next(err);
  }
};

export const getLead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await loadLead(req, req.params.id);
    const lead = await prisma.lead.findUniqueOrThrow({
      where: { id: req.params.id },
      select: {
        ...leadSelect,
        activities: { orderBy: { createdAt: 'desc' }, select: { id: true, activityType: true, notes: true, createdAt: true, agent: { select: { fullName: true } } } },
        appointments: { orderBy: { scheduledDateTime: 'desc' }, select: { id: true, referenceCode: true, status: true, scheduledDateTime: true } },
      },
    });
    sendSuccess(res, lead, 'Lead retrieved');
  } catch (err) {
    next(err);
  }
};

export const updateLeadStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const existing = await loadLead(req, req.params.id);
    const { status, notes, lostReason } = req.body as { status: LeadStatus; notes?: string; lostReason?: string | null };
    if (status === LeadStatus.LOST && !lostReason) {
      throw new AppError('Provide a reason when marking a lead as lost', 400, 'VALIDATION_ERROR', { lostReason: ['Provide a reason'] });
    }
    const updated = await prisma.$transaction(async (tx) => {
      const lead = await tx.lead.update({ where: { id: existing.id }, data: { status, lostReason: status === LeadStatus.LOST ? lostReason : null }, select: leadSelect });
      await tx.leadActivity.create({
        data: { leadId: existing.id, agentId: req.user!.id, activityType: ActivityType.STATUS_CHANGE, notes: `Status changed from ${existing.status} to ${status}${notes ? ` — ${notes}` : ''}` },
      });
      return lead;
    });
    sendSuccess(res, updated, 'Lead status updated');
  } catch (err) {
    next(err);
  }
};

export const updateLeadPriority = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const existing = await loadLead(req, req.params.id);
    const updated = await prisma.lead.update({ where: { id: existing.id }, data: { priority: req.body.priority }, select: leadSelect });
    sendSuccess(res, updated, 'Lead priority updated');
  } catch (err) {
    next(err);
  }
};

export const assignLead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const existing = await loadLead(req, req.params.id);
    const { agentId } = req.body as { agentId: string | null };
    if (agentId) {
      const agent = await prisma.user.findFirst({ where: { id: agentId, isActive: true }, select: { id: true, fullName: true } });
      if (!agent) throw new AppError('Selected agent is not available', 400, 'VALIDATION_ERROR', { agentId: ['Selected agent is not available'] });
    }
    const updated = await prisma.$transaction(async (tx) => {
      const lead = await tx.lead.update({ where: { id: existing.id }, data: { assignedAgentId: agentId }, select: leadSelect });
      await tx.leadActivity.create({
        data: { leadId: existing.id, agentId: req.user!.id, activityType: ActivityType.NOTE, notes: agentId ? `Lead assigned to ${lead.assignedAgent?.fullName}` : 'Lead unassigned' },
      });
      if (agentId && agentId !== req.user!.id) {
        await tx.notification.create({ data: { recipientUserId: agentId, title: 'Lead assigned to you', message: `${existing.fullName} was assigned to you.`, actionUrl: `/admin/leads/${existing.id}` } });
      }
      return lead;
    });
    sendSuccess(res, updated, 'Lead assignment updated');
  } catch (err) {
    next(err);
  }
};

export const addLeadActivity = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const existing = await loadLead(req, req.params.id);
    const { activityType, notes, nextFollowUpDate } = req.body as { activityType: ActivityType; notes: string; nextFollowUpDate?: Date | null };
    const activity = await prisma.$transaction(async (tx) => {
      if (nextFollowUpDate !== undefined) await tx.lead.update({ where: { id: existing.id }, data: { nextFollowUpDate } });
      return tx.leadActivity.create({ data: { leadId: existing.id, agentId: req.user!.id, activityType, notes }, select: { id: true, activityType: true, notes: true, createdAt: true, agent: { select: { fullName: true } } } });
    });
    sendSuccess(res, activity, 'Activity recorded', 201);
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------- Appointments

const appointmentSelect = {
  id: true,
  referenceCode: true,
  scheduledDateTime: true,
  appointmentType: true,
  status: true,
  visitorNotes: true,
  agentNotes: true,
  property: { select: { id: true, title: true, slug: true } },
  lead: { select: { id: true, fullName: true, phone: true, email: true } },
  agent: { select: { id: true, fullName: true } },
} satisfies Prisma.AppointmentSelect;

export const listAppointments = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { status, upcoming, page, limit } = req.query as unknown as { status?: AppointmentStatus; upcoming?: string; page: number; limit: number };
    const where: Prisma.AppointmentWhereInput = {};
    if (!isAdminRole(req.user!.role)) where.agentId = req.user!.id;
    if (status) where.status = status;
    if (upcoming === 'true') where.scheduledDateTime = { gte: new Date() };
    const [total, rows] = await Promise.all([
      prisma.appointment.count({ where }),
      prisma.appointment.findMany({ where, orderBy: { scheduledDateTime: upcoming === 'true' ? 'asc' : 'desc' }, skip: (page - 1) * limit, take: limit, select: appointmentSelect }),
    ]);
    const totalPages = Math.ceil(total / limit);
    sendSuccess(res, rows, 'Appointments retrieved', 200, { page, limit, total, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 });
  } catch (err) {
    next(err);
  }
};

export const updateAppointment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const existing = await prisma.appointment.findUnique({ where: { id: req.params.id }, select: { id: true, agentId: true, status: true, leadId: true } });
    if (!existing) throw new AppError('Appointment not found', 404, 'RESOURCE_NOT_FOUND');
    if (!isAdminRole(req.user!.role) && existing.agentId !== req.user!.id) throw new AppError('You do not have access to this appointment', 403, 'FORBIDDEN');
    const { status, scheduledDateTime, agentId, agentNotes } = req.body as { status?: AppointmentStatus; scheduledDateTime?: Date; agentId?: string | null; agentNotes?: string | null };
    if (agentId !== undefined && !isAdminRole(req.user!.role)) throw new AppError('Only administrators can reassign appointments', 403, 'FORBIDDEN');
    if (scheduledDateTime && scheduledDateTime.getTime() < Date.now()) {
      throw new AppError('Choose a future date and time', 400, 'VALIDATION_ERROR', { scheduledDateTime: ['Choose a future date and time'] });
    }
    const nextStatus = scheduledDateTime && !status && existing.status !== AppointmentStatus.REQUESTED ? AppointmentStatus.RESCHEDULED : status;
    const updated = await prisma.appointment.update({ where: { id: existing.id }, data: { status: nextStatus, scheduledDateTime, agentId, agentNotes }, select: appointmentSelect });
    if (existing.leadId) {
      await prisma.leadActivity.create({ data: { leadId: existing.leadId, agentId: req.user!.id, activityType: ActivityType.NOTE, notes: `Appointment ${updated.referenceCode} updated${nextStatus ? ` — ${nextStatus}` : ''}` } });
    }
    if (updated.lead && updated.property && nextStatus && ['CONFIRMED', 'CANCELLED', 'RESCHEDULED'].includes(nextStatus)) {
      sendAppointmentUpdate({ to: updated.lead.email, fullName: updated.lead.fullName, propertyTitle: updated.property.title, when: updated.scheduledDateTime, status: nextStatus, reference: updated.referenceCode });
    }
    sendSuccess(res, updated, 'Appointment updated');
  } catch (err) {
    next(err);
  }
};

// ------------------------------------------------------- Analytics & lookups

export const getOverview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const admin = isAdminRole(req.user!.role);
    // Optional date range (?days=7|30|90|365). Applies to lead and activity metrics; inventory is always current.
    const days = Number((req.query as { days?: string }).days);
    const since = Number.isFinite(days) && days > 0 && days <= 3650 ? new Date(Date.now() - days * 86_400_000) : null;
    const leadScope: Prisma.LeadWhereInput = {
      ...(admin ? {} : { assignedAgentId: req.user!.id }),
      ...(since ? { createdAt: { gte: since } } : {}),
    };
    const aptScope: Prisma.AppointmentWhereInput = admin ? {} : { agentId: req.user!.id };
    const propScope: Prisma.PropertyWhereInput = admin ? {} : { listingAgentId: req.user!.id };
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [total, published, drafts, sold, rented, leadsTotal, leadsNew, leadsToday, won, byStatus, upcoming, pending, recentLeads, recentActivity] = await Promise.all([
      prisma.property.count({ where: propScope }),
      prisma.property.count({ where: { ...propScope, publicationStatus: PublicationStatus.PUBLISHED } }),
      prisma.property.count({ where: { ...propScope, publicationStatus: PublicationStatus.DRAFT } }),
      prisma.property.count({ where: { ...propScope, availabilityStatus: AvailabilityStatus.SOLD } }),
      prisma.property.count({ where: { ...propScope, availabilityStatus: AvailabilityStatus.RENTED } }),
      prisma.lead.count({ where: leadScope }),
      prisma.lead.count({ where: { ...leadScope, status: LeadStatus.NEW } }),
      prisma.lead.count({ where: { ...leadScope, createdAt: { gte: startOfDay } } }),
      prisma.lead.count({ where: { ...leadScope, status: LeadStatus.WON } }),
      prisma.lead.groupBy({ by: ['status'], where: leadScope, _count: { _all: true } }),
      prisma.appointment.count({ where: { ...aptScope, scheduledDateTime: { gte: new Date() }, status: { in: [AppointmentStatus.REQUESTED, AppointmentStatus.CONFIRMED, AppointmentStatus.RESCHEDULED] } } }),
      prisma.appointment.count({ where: { ...aptScope, status: AppointmentStatus.REQUESTED } }),
      prisma.lead.findMany({ where: leadScope, orderBy: { createdAt: 'desc' }, take: 6, select: leadSelect }),
      prisma.leadActivity.findMany({ where: { ...(admin ? {} : { lead: { assignedAgentId: req.user!.id } }), ...(since ? { createdAt: { gte: since } } : {}) }, orderBy: { createdAt: 'desc' }, take: 8, select: { id: true, activityType: true, notes: true, createdAt: true, lead: { select: { id: true, referenceCode: true, fullName: true } }, agent: { select: { fullName: true } } } }),
    ]);

    sendSuccess(res, {
      inventory: { totalProperties: total, published, drafts, sold, rented },
      leads: { total: leadsTotal, new: leadsNew, newToday: leadsToday, won, conversionRate: leadsTotal ? Math.round((won / leadsTotal) * 1000) / 10 : 0, byStatus: byStatus.map((s) => ({ status: s.status, count: s._count._all })) },
      appointments: { upcoming, pendingConfirmation: pending },
      recentLeads,
      recentActivities: recentActivity,
    }, 'Overview retrieved');
  } catch (err) {
    next(err);
  }
};

export const getLookups = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const [locations, categories, amenities, developments, agents] = await Promise.all([
      prisma.location.findMany({ orderBy: [{ city: 'asc' }, { area: 'asc' }], select: { id: true, city: true, area: true, society: true } }),
      prisma.propertyCategory.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true, slug: true, parentType: true } }),
      prisma.amenity.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true, category: true } }),
      prisma.development.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true, developerName: true, description: true, bannerImage: true } }),
      prisma.user.findMany({ where: { isActive: true }, orderBy: { fullName: 'asc' }, select: { id: true, fullName: true, role: true } }),
    ]);
    sendSuccess(res, { locations, categories, amenities, developments, agents }, 'Lookups retrieved');
  } catch (err) {
    next(err);
  }
};

export const listNotifications = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const [items, unread] = await Promise.all([
      prisma.notification.findMany({ where: { recipientUserId: req.user!.id }, orderBy: { createdAt: 'desc' }, take: 20 }),
      prisma.notification.count({ where: { recipientUserId: req.user!.id, isRead: false } }),
    ]);
    sendSuccess(res, { items, unread }, 'Notifications retrieved');
  } catch (err) {
    next(err);
  }
};

export const markNotificationsRead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await prisma.notification.updateMany({ where: { recipientUserId: req.user!.id, isRead: false }, data: { isRead: true } });
    sendSuccess(res, null, 'Notifications marked as read');
  } catch (err) {
    next(err);
  }
};

