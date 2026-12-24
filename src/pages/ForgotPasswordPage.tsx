import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/entrar`,
    });
    setLoading(false);
    setSent(true);
  };

  return (
    <div className="min-h-screen bg-gala-gradient flex items-center justify-center px-4 pt-24 pb-12">
      <div className="gala-card rounded-2xl p-8 w-full max-w-md">
        <h1 className="font-serif text-3xl text-ivory text-center mb-2">Recuperar Palavra-passe</h1>
        <p className="text-sm text-ivory/65 text-center mb-6">
          Indica o email associado à tua conta para receberes o link de recuperação.
        </p>

        {sent ? (
          <div className="text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-gold mx-auto" />
            <p className="text-sm text-ivory/80">
              Se o email existir na plataforma, enviámos as instruções de recuperação.
            </p>
            <Link to="/entrar" className="inline-block text-xs uppercase tracking-widest text-gold hover:underline">
              Voltar ao login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <Mail className="w-4 h-4 text-gold/70 absolute left-3.5 top-3.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="o.teu@email.pt"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-navy-obsidian/80 border border-gold/25 text-ivory text-sm focus:outline-none focus:border-gold"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-gold text-navy-obsidian font-semibold text-xs uppercase tracking-[0.2em]"
            >
              {loading ? 'A enviar...' : 'Enviar Link'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
