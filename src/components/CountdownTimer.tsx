import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface CountdownProps {
  targetDateIso?: string;
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export const CountdownTimer: React.FC<CountdownProps> = ({
  targetDateIso = '2027-06-09T20:00:00+01:00', // Portugal WEST (UTC+1 in June)
}) => {
  const calculateTimeLeft = (): TimeLeft => {
    const target = new Date(targetDateIso).getTime();
    const now = Date.now();
    const diff = Math.max(0, target - now);

    return {
      days: Math.floor(diff / (1000 * 60 * 60 * 24)),
      hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
      minutes: Math.floor((diff / 1000 / 60) % 60),
      seconds: Math.floor((diff / 1000) % 60),
    };
  };

  const [timeLeft, setTimeLeft] = useState<TimeLeft>(calculateTimeLeft);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);
    return () => clearInterval(timer);
  }, [targetDateIso]);

  const units = [
    { label: 'Dias', value: timeLeft.days },
    { label: 'Horas', value: timeLeft.hours },
    { label: 'Minutos', value: timeLeft.minutes },
    { label: 'Segundos', value: timeLeft.seconds },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 max-w-3xl mx-auto">
      {units.map((unit, idx) => (
        <motion.div
          key={unit.label}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: idx * 0.1 }}
          className="gala-card rounded-2xl p-6 text-center relative overflow-hidden"
        >
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/50 to-transparent" />
          <span className="block font-serif text-4xl sm:text-5xl md:text-6xl font-semibold text-gold-gradient tabular-nums">
            {String(unit.value).padStart(2, '0')}
          </span>
          <span className="mt-2 block text-[11px] uppercase tracking-[0.25em] text-ivory/70">
            {unit.label}
          </span>
        </motion.div>
      ))}
    </div>
  );
};
