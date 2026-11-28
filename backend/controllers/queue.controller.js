// backend/controllers/queue.controller.js
import * as queueService from '../services/queueEngine.service.js';
import { todayInTZ } from '../utils/date.js';

export async function getQueue(req, res, next) {
  try {
    const doctorId = req.params.doctorId;
    const date = req.query.date || todayInTZ();
    const data = await queueService.getQueueState(doctorId, date);

    // Receptionists must not see consultation notes (SECURITY.md §5 / S-02)
    if (req.user && req.user.role === 'receptionist') {
      data.appointments = data.appointments.map(({ notes, ...rest }) => rest);
    }

    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getQueueStatus(req, res, next) {
  try {
    const doctorId = req.params.doctorId;
    const date = req.query.date || todayInTZ();
    const data = await queueService.getQueueState(doctorId, date);

    // Stripped of PII and priority for public live display (FR-B15 / SECURITY.md §5.2 / S-12)
    const publicData = {
      doctorId,
      date,
      currentToken: data.currentToken,
      status: data.status,
      counters: data.counters,
      tokens: data.appointments.map((a) => ({
        tokenNumber: a.tokenNumber,
        status: a.status,
        slotTime: a.slotTime
      }))
    };

    res.status(200).json({ success: true, data: publicData });
  } catch (err) {
    next(err);
  }
}

export async function estimateWait(req, res, next) {
  try {
    const doctorId = req.params.doctorId;
    const date = req.query.date || todayInTZ();
    const tokenNumber = Number(req.query.tokenNumber || 1);
    const estimate = await queueService.estimateWait(doctorId, date, tokenNumber);
    res.status(200).json({ success: true, data: estimate });
  } catch (err) {
    next(err);
  }
}

export async function callNext(req, res, next) {
  try {
    const doctorId = req.params.doctorId;
    const date = req.body.date || todayInTZ();
    const appointment = await queueService.callNext(
      doctorId,
      date,
      req.user.id,
      req.user.role,
      req.user.linkedDoctorId
    );
    res.status(200).json({ success: true, data: appointment });
  } catch (err) {
    next(err);
  }
}

export async function startConsultation(req, res, next) {
  try {
    const doctorId = req.params.doctorId;
    const appointmentId = req.body.appointmentId;
    const appointment = await queueService.startConsultation(
      appointmentId,
      doctorId,
      req.user.id,
      req.user.role,
      req.user.linkedDoctorId
    );
    res.status(200).json({ success: true, data: appointment });
  } catch (err) {
    next(err);
  }
}

export async function completeConsultation(req, res, next) {
  try {
    const doctorId = req.params.doctorId;
    const appointmentId = req.body.appointmentId;
    const notes = req.body.notes || '';
    const appointment = await queueService.completeConsultation(
      appointmentId,
      doctorId,
      notes,
      req.user.id,
      req.user.role,
      req.user.linkedDoctorId
    );
    res.status(200).json({ success: true, data: appointment });
  } catch (err) {
    next(err);
  }
}

export async function skip(req, res, next) {
  try {
    const doctorId = req.params.doctorId;
    const appointmentId = req.body.appointmentId;
    const appointment = await queueService.skipToken(
      appointmentId,
      doctorId,
      req.user.id,
      req.user.role,
      req.user.linkedDoctorId
    );
    res.status(200).json({ success: true, data: appointment });
  } catch (err) {
    next(err);
  }
}

export async function recall(req, res, next) {
  try {
    const doctorId = req.params.doctorId;
    const appointmentId = req.body.appointmentId;
    const appointment = await queueService.recallToken(
      appointmentId,
      doctorId,
      req.user.id,
      req.user.role,
      req.user.linkedDoctorId
    );
    res.status(200).json({ success: true, data: appointment });
  } catch (err) {
    next(err);
  }
}

export async function noShow(req, res, next) {
  try {
    const doctorId = req.params.doctorId;
    const appointmentId = req.body.appointmentId;
    const appointment = await queueService.markNoShow(
      appointmentId,
      doctorId,
      req.user.id,
      req.user.role,
      req.user.linkedDoctorId
    );
    res.status(200).json({ success: true, data: appointment });
  } catch (err) {
    next(err);
  }
}

export async function pauseQueue(req, res, next) {
  try {
    const doctorId = req.params.doctorId;
    const date = req.body.date || todayInTZ();
    const queue = await queueService.pauseQueue(
      doctorId,
      date,
      req.user.id,
      req.user.role,
      req.user.linkedDoctorId
    );
    res.status(200).json({ success: true, data: queue });
  } catch (err) {
    next(err);
  }
}

export async function resumeQueue(req, res, next) {
  try {
    const doctorId = req.params.doctorId;
    const date = req.body.date || todayInTZ();
    const queue = await queueService.resumeQueue(
      doctorId,
      date,
      req.user.id,
      req.user.role,
      req.user.linkedDoctorId
    );
    res.status(200).json({ success: true, data: queue });
  } catch (err) {
    next(err);
  }
}
