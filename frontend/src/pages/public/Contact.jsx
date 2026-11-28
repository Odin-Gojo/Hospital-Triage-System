// frontend/src/pages/public/Contact.jsx
import React, { useState } from 'react';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { MapPin, Phone, Mail, Clock, Send, CheckCircle2 } from 'lucide-react';

export default function Contact() {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="max-w-4xl mx-auto py-8 text-left space-y-10">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
          GET IN TOUCH
        </span>
        <h1 className="text-3xl font-bold font-display text-slate-900 mt-1">
          Hospital Contact & Reception Desk
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Have an inquiry about outpatient timings or token bookings? Reach our 24/7 help desk.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
            <h4 className="text-sm font-bold font-display text-slate-900">Hospital Central Campus</h4>
            <div className="space-y-2 text-xs text-slate-600">
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                <span>100 Health Way, Medical Center Plaza, Metropolis, NY 10001</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-teal-600 shrink-0" />
                <span>OPD Reception: +1 (555) 019-2831</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="text-rose-700 font-semibold">24/7 Emergency Line: +1 (555) 911-0000</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-teal-600 shrink-0" />
                <span>reception@metrogenehealth.org</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-teal-600 shrink-0" />
                <span>OPD Hours: Monday – Saturday (8:00 AM – 7:00 PM)</span>
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          {submitted ? (
            <div className="py-8 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <h4 className="text-base font-bold text-slate-900">Message Received</h4>
              <p className="text-xs text-slate-500">Our patient relations team will respond promptly.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h3 className="text-base font-bold font-display text-slate-900">Send an Inquiry</h3>
              <Input label="Your Name" placeholder="e.g. John Doe" required />
              <Input label="Email or Phone" placeholder="contact@example.com" required />
              <div className="text-left">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Message / Question
                </label>
                <textarea
                  rows="3"
                  required
                  placeholder="Inquire about department slots or queue status..."
                  className="w-full rounded-xl border border-slate-300 p-3 text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
              </div>
              <Button type="submit" variant="primary" icon={Send} className="w-full">
                Submit Inquiry
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
