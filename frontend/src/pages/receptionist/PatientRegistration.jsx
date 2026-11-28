// frontend/src/pages/receptionist/PatientRegistration.jsx
import React, { useState } from 'react';
import { getStoredState, saveStoredState } from '../../services/mockStore/initialStore';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import ErrorBanner from '../../components/common/ErrorBanner';
import { User, Phone, Mail, UserPlus, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ReceptionPatientRegistration() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [existingUser, setExistingUser] = useState(null);
  const [createdUser, setCreatedUser] = useState(null);
  const [error, setError] = useState(null);

  const handlePhoneBlur = () => {
    if (!phone.trim()) return;
    const store = getStoredState();
    const found = store.users.find((u) => u.phone === phone.trim());
    if (found) {
      setExistingUser(found);
    } else {
      setExistingUser(null);
    }
  };

  const handleRegister = (e) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      setError('Name and phone number are required.');
      return;
    }

    const store = getStoredState();
    // Duplicate check per SH-I2
    const found = store.users.find((u) => u.phone === phone.trim());
    if (found) {
      setExistingUser(found);
      setError('A patient profile with this phone number already exists.');
      return;
    }

    const newUser = {
      id: `u-pat-${Date.now()}`,
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || `${phone.trim()}@walkin.hospital.local`,
      role: 'patient',
      status: 'active',
      createdAt: new Date().toISOString()
    };

    store.users.push(newUser);
    saveStoredState(store);
    setCreatedUser(newUser);
    setError(null);
  };

  return (
    <div className="max-w-xl mx-auto py-6 text-left space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
          FRONT DESK DIRECTORY
        </span>
        <h1 className="text-2xl font-bold font-display text-slate-900 mt-0.5">
          Register Walk-In Patient
        </h1>
        <p className="text-xs text-slate-500">
          Create permanent patient profile with automatic duplicate phone detection.
        </p>
      </div>

      {error && <ErrorBanner error={error} />}

      {existingUser && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-2">
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>Existing Patient Found in System!</span>
          </div>
          <p>
            Patient <strong className="text-amber-950">{existingUser.name}</strong> is already registered under {existingUser.phone}.
          </p>
          <Link to="/receptionist/walk-in">
            <Button size="sm" variant="warning" className="mt-1" icon={ArrowRight}>
              Proceed Directly to Token Issuer
            </Button>
          </Link>
        </div>
      )}

      {createdUser ? (
        <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
          <h3 className="text-lg font-bold font-display text-slate-900">
            Patient Registered Successfully!
          </h3>
          <p className="text-xs text-slate-500">
            Profile created for {createdUser.name} ({createdUser.phone}). ID: {createdUser.id}
          </p>
          <div className="pt-2 flex justify-center gap-2">
            <Link to="/receptionist/walk-in">
              <Button variant="primary" size="md">
                Issue Queue Token Now
              </Button>
            </Link>
            <Button
              variant="outline"
              size="md"
              onClick={() => {
                setCreatedUser(null);
                setName('');
                setPhone('');
                setEmail('');
              }}
            >
              Register Another
            </Button>
          </div>
        </div>
      ) : (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
          <form onSubmit={handleRegister} className="space-y-4">
            <Input
              label="Contact Phone Number"
              type="tel"
              icon={Phone}
              placeholder="e.g. 9876543210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onBlur={handlePhoneBlur}
              required
            />

            <Input
              label="Full Name"
              icon={User}
              placeholder="e.g. Bruce Wayne"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <Input
              label="Email Address (Optional)"
              type="email"
              icon={Mail}
              placeholder="patient@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <Button
              type="submit"
              variant="primary"
              size="md"
              icon={UserPlus}
              className="w-full"
            >
              Save Patient Profile
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
