// frontend/src/pages/receptionist/PatientRegistration.jsx
import React, { useState } from 'react';
import { searchPatients } from '../../services/api/receptionApi';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import ErrorBanner from '../../components/common/ErrorBanner';
import { User, Phone, Mail, UserPlus, AlertTriangle, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export default function ReceptionPatientRegistration() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [existingUser, setExistingUser] = useState(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState(null);

  const handlePhoneBlur = async () => {
    const cleanPhone = phone.trim();
    if (cleanPhone.length < 4) {
      setExistingUser(null);
      return;
    }

    try {
      setChecking(true);
      setError(null);
      const res = await searchPatients(cleanPhone);
      const matches = res.data || [];
      const exactOrFirst =
        matches.find((u) => (u.phone || '').includes(cleanPhone.replace(/\D/g, '').slice(-10))) ||
        matches[0] ||
        null;
      setExistingUser(exactOrFirst);
    } catch (err) {
      setError(err.message || 'Unable to verify existing patient records.');
    } finally {
      setChecking(false);
    }
  };

  const handleProceed = (e) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      setError('Name and phone number are required.');
      return;
    }

    navigate('/receptionist/walk-in', {
      state: {
        name: existingUser ? existingUser.name : name.trim(),
        phone: existingUser ? existingUser.phone : phone.trim(),
        email: email.trim()
      }
    });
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
          Automatic duplicate phone detection before issuing a walk-in token.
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
            Patient <strong className="text-amber-950">{existingUser.name}</strong> is already registered under {existingUser.phone}. Reusing this profile avoids duplicates.
          </p>
          <Link
            to="/receptionist/walk-in"
            state={{ name: existingUser.name, phone: existingUser.phone }}
          >
            <Button size="sm" variant="warning" className="mt-1" icon={ArrowRight}>
              Use Existing Profile & Issue Token
            </Button>
          </Link>
        </div>
      )}

      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
        <form onSubmit={handleProceed} className="space-y-4">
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
            isLoading={checking}
            className="w-full"
          >
            Proceed to Walk-In Token Issuer
          </Button>
        </form>
      </div>
    </div>
  );
}
