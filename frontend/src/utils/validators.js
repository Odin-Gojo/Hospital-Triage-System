// frontend/src/utils/validators.js

export function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(String(email).toLowerCase());
}

export function validatePhone(phone) {
  const re = /^[0-9+() -]{7,15}$/;
  return re.test(String(phone).trim());
}

export function validatePassword(password) {
  return typeof password === 'string' && password.length >= 6;
}
