// frontend/src/components/cards/DoctorCard.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import { Star, Clock, MapPin, Calendar, ArrowRight } from 'lucide-react';
import Button from '../common/Button';

export default function DoctorCard({ doctor, onBook }) {
  if (!doctor) return null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between text-left group">
      <div>
        <div className="flex items-start gap-4 mb-4">
          <img
            src={doctor.avatar || 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=400&q=80'}
            alt={doctor.name}
            className="w-16 h-16 rounded-2xl object-cover border border-slate-100 shadow-sm shrink-0 group-hover:scale-105 transition-transform"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs text-amber-500 font-bold mb-1">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span>{doctor.rating || '4.9'}</span>
              <span className="text-slate-400 font-normal">({doctor.reviewsCount || 100}+ reviews)</span>
            </div>
            <h3 className="text-base font-bold font-display text-slate-900 truncate">
              {doctor.name}
            </h3>
            <p className="text-xs font-semibold text-teal-700 mt-0.5">
              {doctor.department?.name || 'Specialist'}
            </p>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              {doctor.qualification}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 py-3 border-t border-b border-slate-100 text-xs mb-4">
          <div className="flex items-center gap-1.5 text-slate-600">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>Avg: ~{doctor.avgConsultMinutes || 12} mins</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-600">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            <span className="truncate">{doctor.roomNumber}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 pt-1">
        <div>
          <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">Consult Fee</span>
          <span className="text-sm font-bold text-slate-900 font-mono">₹{doctor.consultationFee}</span>
        </div>

        {onBook ? (
          <Button size="sm" variant="primary" onClick={() => onBook(doctor.id)}>
            Book Token
          </Button>
        ) : (
          <Link to={`/book/${doctor.id}`}>
            <Button size="sm" variant="primary" icon={ArrowRight}>
              Book Token
            </Button>
          </Link>
        )}
      </div>
    </div>
  );
}
