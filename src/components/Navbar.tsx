import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, Shield, QrCode, User, LogOut } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export const Navbar: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, profile, adminRole, signOut } = useAuth();
  const location = useLocation();

  const navLinks = [
    { label: 'O Evento', href: '/#nossa-noite' },
    { label: 'Experiências', href: '/#experiencias' },
    { label: 'Programa', href: '/#programa' },
    { label: 'Preços', href: '/#precos' },
    { label: 'Galeria', href: '/galeria' },
    { label: 'FAQ', href: '/#faq' },
  ];

  const isHome = location.pathname === '/';

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-navy-obsidian/80 backdrop-blur-md border-b border-gold/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-full border border-gold/50 bg-navy-deep flex items-center justify-center text-gold font-serif text-lg font-semibold group-hover:border-gold transition-colors">
            BF
          </div>
          <div className="leading-tight">
            <span className="block font-serif text-lg tracking-wider text-ivory">
              BAILE DE FINALISTAS
            </span>
            <span className="block text-[10px] tracking-[0.25em] uppercase text-gold">
              D. Afonso Sanches · 2027
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-7">
          {navLinks.map((item) =>
            item.href.startsWith('/#') && isHome ? (
              <a
                key={item.label}
                href={item.href.replace('/', '')}
                className="text-xs uppercase tracking-[0.18em] text-ivory/80 hover:text-gold transition-colors"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.label}
                to={item.href}
                className="text-xs uppercase tracking-[0.18em] text-ivory/80 hover:text-gold transition-colors"
              >
                {item.label}
              </Link>
            )
          )}
        </nav>

        {/* Actions */}
        <div className="hidden lg:flex items-center gap-3">
          {adminRole && (
            <>
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase tracking-wider text-gold border border-gold/30 rounded-lg hover:bg-gold/10 transition-colors"
              >
                <Shield className="w-3.5 h-3.5" />
                Admin
              </Link>
              {(adminRole === 'superadmin' || adminRole === 'admin' || adminRole === 'checkin_team') && (
                <Link
                  to="/checkin"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase tracking-wider text-ivory/90 border border-ivory/20 rounded-lg hover:border-gold/50 transition-colors"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  Entradas
                </Link>
              )}
            </>
          )}

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                to="/area-pessoal"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gold text-navy-obsidian text-xs font-semibold uppercase tracking-wider hover:bg-gold-light transition-colors"
              >
                <User className="w-3.5 h-3.5" />
                {profile?.full_name?.split(' ')[0] || 'Área Pessoal'}
              </Link>
              <button
                onClick={signOut}
                title="Terminar sessão"
                className="p-2 text-ivory/70 hover:text-gold transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                to="/entrar"
                className="text-xs uppercase tracking-[0.18em] text-ivory/90 hover:text-gold transition-colors px-3 py-2"
              >
                Entrar
              </Link>
              <Link
                to="/inscricao"
                className="px-5 py-2.5 rounded-lg bg-gold text-navy-obsidian text-xs font-semibold uppercase tracking-[0.15em] hover:bg-gold-light transition-all shadow-lg shadow-gold/10"
              >
                Inscrever-me
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="lg:hidden p-2 text-ivory hover:text-gold transition-colors"
          aria-label="Abrir menu"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-navy-night border-b border-gold/20 overflow-hidden"
          >
            <div className="px-4 py-6 space-y-4">
              {navLinks.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="block text-sm uppercase tracking-[0.18em] text-ivory/85 hover:text-gold py-1"
                >
                  {item.label}
                </a>
              ))}
              <div className="pt-4 border-t border-gold/15 flex flex-col gap-3">
                {user ? (
                  <>
                    <Link
                      to="/area-pessoal"
                      onClick={() => setMobileOpen(false)}
                      className="w-full text-center py-3 rounded-lg bg-gold text-navy-obsidian text-xs font-semibold uppercase tracking-wider"
                    >
                      Área Pessoal
                    </Link>
                    {adminRole && (
                      <>
                        <Link
                          to="/admin"
                          onClick={() => setMobileOpen(false)}
                          className="w-full text-center py-3 rounded-lg border border-gold/40 text-gold text-xs uppercase tracking-wider"
                        >
                          Painel Administrativo
                        </Link>
                        {(adminRole === 'superadmin' || adminRole === 'admin' || adminRole === 'checkin_team') && (
                          <Link
                            to="/checkin"
                            onClick={() => setMobileOpen(false)}
                            className="w-full text-center py-3 rounded-lg border border-ivory/25 text-ivory text-xs uppercase tracking-wider"
                          >
                            Entradas (Scanner QR)
                          </Link>
                        )}
                      </>
                    )}
                    <button
                      onClick={() => {
                        signOut();
                        setMobileOpen(false);
                      }}
                      className="w-full text-center py-2.5 text-xs uppercase tracking-wider text-ivory/70"
                    >
                      Terminar Sessão
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/entrar"
                      onClick={() => setMobileOpen(false)}
                      className="w-full text-center py-3 rounded-lg border border-gold/30 text-ivory text-xs uppercase tracking-wider"
                    >
                      Entrar
                    </Link>
                    <Link
                      to="/inscricao"
                      onClick={() => setMobileOpen(false)}
                      className="w-full text-center py-3 rounded-lg bg-gold text-navy-obsidian text-xs font-semibold uppercase tracking-wider"
                    >
                      Garantir Inscrição
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
