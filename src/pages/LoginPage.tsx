import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Mail, ArrowRight, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      navigate('/selecionar-evento', { replace: true });
    }
  }, [user, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setError('Preenche o email e a palavra-passe.');
      return;
    }

    setLoading(true);
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    setLoading(false);

    if (authError) {
      const msg = authError.message.toLowerCase();
      if (msg.includes('invalid login credentials')) {
        setError('Email ou palavra-passe incorretos.');
      } else if (msg.includes('email not confirmed')) {
        setError('O teu email ainda não foi confirmado.');
      } else if (msg.includes('too many requests')) {
        setError('Demasiadas tentativas. Aguarda alguns segundos e tenta novamente.');
      } else {
        setError('Não foi possível iniciar sessão. Verifica os teus dados.');
      }
      return;
    }

    navigate('/selecionar-evento');
  };

  return (
    <div className="min-h-screen bg-gala-gradient flex items-center justify-center px-4 pt-24 pb-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="gala-card rounded-2xl p-8 sm:p-10 w-full max-w-md"
      >
        <div className="text-center mb-8">
          <p className="text-xs uppercase tracking-[0.25em] text-gold mb-2">Área Reservada</p>
          <h1 className="font-serif text-4xl text-ivory">Iniciar Sessão</h1>
        </div>

        {error && (
          <div className="mb-6 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-xs uppercase tracking-wider text-ivory/70 mb-2">Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gold/70 absolute left-3.5 top-3.5" />
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="o.teu@email.pt"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-navy-obsidian/80 border border-gold/25 text-ivory text-sm focus:outline-none focus:border-gold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-ivory/70 mb-2">Palavra-passe</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gold/70 absolute left-3.5 top-3.5" />
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-11 py-3 rounded-xl bg-navy-obsidian/80 border border-gold/25 text-ivory text-sm focus:outline-none focus:border-gold"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3.5 text-ivory/50 hover:text-gold transition-colors"
                aria-label="Mostrar ou ocultar palavra-passe"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex justify-end">
            <Link to="/recuperar-passe" className="text-xs text-gold hover:underline">
              Esqueceste-te da palavra-passe?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-gold text-navy-obsidian font-semibold text-xs uppercase tracking-[0.2em] hover:bg-gold-light transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? 'A entrar...' : 'Entrar'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ivory/60">
          Ainda não tens conta?{' '}
          <Link to="/inscricao" className="text-gold hover:underline">
            Fazer inscrição
          </Link>
        </p>
      </motion.div>
    </div>
  );
};
