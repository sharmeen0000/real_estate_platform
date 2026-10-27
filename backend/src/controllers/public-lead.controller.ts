import { Request, Response, NextFunction } from 'express';
import { AppointmentStatus, ActivityType, PublicationStatus } from '@prisma/client';
import { prisma } from '../config/database';
import { sendSuccess, AppError } from '../utils/api-response';
import { CreateLeadInput, CreateAppointmentInput } from '../validators/lead.validator';
import { notifyStaff, makeReference } from '../services/notification.service';
import { notifyAdminNewLead } from '../services/mailer.service';

const resolveProperty = async (propertyId?: string) => {
  if (!propertyId) return null;
  const property = await prisma.property.findFirst({
    where: { id: propertyId, publicationStatus: PublicationStatus.PUBLISHED },
    select: { id: true, title: true, listingAgentId: true },
  });
  if (!property) throw new AppError('The selected property is not available', 404, 'PROPERTY_NOT_FOUND');
  return property;
};

export const createLead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const body = req.body as CreateLeadInput;
    const property = await resolveProperty(body.propertyId);

    // Duplicate-submission guard: same phone + property within 10 minutes
    const recent = await prisma.lead.findFirst({
      where: {
        phone: body.phone,
        propertyId: property?.id ?? null,
        createdAt: { gte: new Date(Date.now() - 10 * 60 * 1000) },
      },
      select: { referenceCode: true, createdAt: true },
    });
    if (recent) {
      sendSuccess(res, recent, 'We already received your inquiry. An agent will contact you shortly.', 200);
      return;
    }

    const lead = await prisma.$transaction(async (tx) => {
      const created = await tx.lead.create({
        data: {
          referenceCode: makeReference('LD'),
          propertyId: property?.id,
          assignedAgentId: property?.listingAgentId ?? null,
          fullName: body.fullName,
          email: body.email,
          phone: body.phone,
          message: body.message,
          source: body.source,
        },
        select: { id: true, referenceCode: true, createdAt: true },
      });
      await tx.leadActivity.create({
        data: { leadId: created.id, activityType: ActivityType.INQUIRY_CREATED, notes: `Inquiry received via ${body.source}` },
      });
      await notifyStaff(
        tx,
        {
          title: 'New lead received',
          message: `${body.fullName} sent an inquiry${property ? ` about ${property.title}` : ''}.`,
          actionUrl: `/admin/leads/${created.id}`,
        },
        [property?.listingAgentId]
      );
      return created;
    });

    notifyAdminNewLead({ referenceCode: lead.referenceCode, fullName: body.fullName, phone: body.phone, email: body.email, message: body.message, propertyTitle: property?.title });
    sendSuccess(
      res,
      { referenceCode: lead.referenceCode, createdAt: lead.createdAt },
      'Inquiry submitted successfully. An agent will contact you shortly.',
      201
    );
  } catch (err) {
    next(err);
  }
};

export const createAppointment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const body = req.body as CreateAppointmentInput;
    if (body.scheduledDateTime.getTime() < Date.now() + 60 * 60 * 1000) {
      throw new AppError('Please choose a time at least one hour from now', 400, 'VALIDATION_ERROR', {
        scheduledDateTime: ['Please choose a time at least one hour from now'],
      });
    }
    const property = await resolveProperty(body.propertyId);
    if (!property) {
      throw new AppError('A property is required to request a viewing', 400, 'VALIDATION_ERROR', {
        propertyId: ['A property is required to request a viewing'],
      });
    }

    const appointment = await prisma.$transaction(async (tx) => {
      const lead = await tx.lead.create({
        data: {
          referenceCode: makeReference('LD'),
          propertyId: property.id,
          assignedAgentId: property.listingAgentId,
          fullName: body.fullName,
          email: body.email,
          phone: body.phone,
          message: body.notes || 'Viewing requested',
          source: 'VIEWING_REQUEST',
          status: 'VIEWING_SCHEDULED',
        },
      });
      await tx.leadActivity.create({
        data: { leadId: lead.id, activityType: ActivityType.INQUIRY_CREATED, notes: 'Viewing requested via website' },
      });
      const created = await tx.appointment.create({
        data: {
          referenceCode: makeReference('APT'),
          leadId: lead.id,
          propertyId: property.id,
          agentId: property.listingAgentId,
          scheduledDateTime: body.scheduledDateTime,
          appointmentType: body.appointmentType,
          status: AppointmentStatus.REQUESTED,
          visitorNotes: body.notes,
        },
        select: { id: true, referenceCode: true, status: true },
      });
      await notifyStaff(
        tx,
        {
          title: 'New viewing request',
          message: `${body.fullName} requested a viewing of ${property.title}.`,
          actionUrl: '/admin/appointments',
        },
        [property.listingAgentId]
      );
      return created;
    });

    sendSuccess(
      res,
      { appointmentReference: appointment.referenceCode, status: appointment.status },
      'Viewing requested. Our team will verify and confirm your slot.',
      201
    );
  } catch (err) {
    next(err);
  }
};
