// backend/controllers/department.controller.js
import * as hospitalService from '../services/hospital.service.js';

export async function getDepartments(req, res, next) {
  try {
    const departments = await hospitalService.getDepartments(req.query.hospitalId);
    res.status(200).json({ success: true, data: departments });
  } catch (err) {
    next(err);
  }
}

export async function getDepartmentById(req, res, next) {
  try {
    const dept = await hospitalService.getDepartmentById(req.params.id);
    res.status(200).json({ success: true, data: dept });
  } catch (err) {
    next(err);
  }
}

export async function createDepartment(req, res, next) {
  try {
    const dept = await hospitalService.createDepartment(req.body, req.user.id, req.ip);
    res.status(201).json({ success: true, data: dept });
  } catch (err) {
    next(err);
  }
}

export async function updateDepartment(req, res, next) {
  try {
    const dept = await hospitalService.updateDepartment(req.params.id, req.body, req.user.id, req.ip);
    res.status(200).json({ success: true, data: dept });
  } catch (err) {
    next(err);
  }
}
