// backend/controllers/reception.controller.js
import * as receptionService from '../services/reception.service.js';
import { todayInTZ } from '../utils/date.js';

export async function walkIn(req, res, next) {
  try {
    const data = {
      ...req.body,
      actorId: req.user.id
    };
    const appointment = await receptionService.registerWalkIn(data);
    res.status(201).json({ success: true, data: appointment });
  } catch (err) {
    next(err);
  }
}

export async function checkIn(req, res, next) {
  try {
    const data = {
      ...req.body,
      actorId: req.user.id
    };
    const appointment = await receptionService.searchAndCheckIn(data);
    res.status(200).json({ success: true, data: appointment });
  } catch (err) {
    next(err);
  }
}

export async function setPriority(req, res, next) {
  try {
    const appointment = await receptionService.setAppointmentPriority(
      req.params.id,
      req.body.priority,
      req.user.id,
      req.user.role
    );
    res.status(200).json({ success: true, data: appointment });
  } catch (err) {
    next(err);
  }
}

export async function getQueues(req, res, next) {
  try {
    const date = req.query.date || todayInTZ();
    const queues = await receptionService.getMultiDoctorQueues(date);
    res.status(200).json({ success: true, data: queues });
  } catch (err) {
    next(err);
  }
}

export async function searchPatients(req, res, next) {
  try {
    const query = req.query.q || '';
    const patients = await receptionService.searchPatients(query);
    res.status(200).json({ success: true, data: patients });
  } catch (err) {
    next(err);
  }
}
