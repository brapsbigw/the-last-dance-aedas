import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, MapPin, Sparkles, ArrowRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export const SelectEventPage: React.FC = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();

  const handleSelectEvent = (eventId: string) => {
    localStorage.setItem('selected_event_id', eventId);
    navigate('/area-pessoal');
  };

  return (
    <div className="min-h-screen bg-gala-gradient pt-28 pb-16 px-4 flex items-center justify-center">
      <div className="max-w-2xl w-full space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <p className="text-xs uppercase tracking-[0.25em] text-gold mb-2">
            Bem-vindo, {profile?.full_name?.split(' ')[0] || 'Participante'}
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-ivory">Selecionar Evento</h1>
          <p className="text-sm text-ivory/65 mt-2">
            Escolhe o evento a que pretendes aceder.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          whileHover={{ y: -3 }}
          onClick={() => handleSelectEvent('the-last-dance-2627')}
          className="gala-card rounded-2xl p-6 sm:p-8 border-gold/40 cursor-pointer transition-all hover:border-gold"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/10 border border-gold/30 text-gold text-[11px] uppercase tracking-widest">
                <Sparkles className="w-3.5 h-3.5" />
                Evento Oficial
              </div>
              <h2 className="font-serif text-3xl text-ivory">
                The Last Dance - Baile 9.º Ano 26/27
              </h2>
              <p className="text-xs uppercase tracking-wider text-gold/80">
                Escola Secundária D. Afonso Sanches
              </p>
              <div className="flex flex-wrap gap-4 pt-1 text-xs text-ivory/75">
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-gold" />
                  9 de junho de 2027 · 18:30 – 04:00
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-gold" />
                  Aquário, Vila do Conde
                </span>
              </div>
            </div>

            <button
              type="button"
              className="px-6 py-3.5 rounded-xl bg-gold text-navy-obsidian font-semibold text-xs uppercase tracking-[0.18em] hover:bg-gold-light transition-colors flex items-center justify-center gap-2 shrink-0"
            >
              Aceder
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
