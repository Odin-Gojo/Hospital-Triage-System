// backend/controllers/auth.controller.js
import * as authService from '../services/auth.service.js';

export async function register(req, res, next) {
  try {
    const result = await authService.registerPatient(req.body);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const result = await authService.loginUser(req.body);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function createStaff(req, res, next) {
  try {
    const staffData = {
      ...req.body,
      actorId: req.user.id,
      ipAddress: req.ip
    };
    const user = await authService.createStaffAccount(staffData);
    res.status(201).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

export async function getProfile(req, res, next) {
  try {
    const user = await authService.getUserById(req.user.id);
    res.status(200).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res) {
  // Stateless JWT logout - client discards token
  res.status(200).json({ success: true, data: { message: 'Logged out successfully' } });
}
