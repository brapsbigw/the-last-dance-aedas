import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Copy, Plus, Bell, Ticket as TicketIcon, CreditCard, UserCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { NotificationItem, Payment, Registration, Ticket } from '@/types/database';
import { DigitalTicketCard } from '@/components/DigitalTicketCard';
import { CountdownTimer } from '@/components/CountdownTimer';

export const ParticipantDashboardPage: React.FC = () => {
  const { user, profile } = useAuth();
  const [registration, setRegistration] = useState<Registration | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [invitations, setInvitations] = useState<any[]>([]);
  const [companions, setCompanions] = useState<any[]>([]);
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [ticketOpen, setTicketOpen] = useState(false);
  const [ticketMsg, setTicketMsg] = useState('');
  const [sendingTicket, setSendingTicket] = useState(false);
  const [ticketSent, setTicketSent] = useState(false);

  const loadDashboard = async () => {
    if (!user) return;
    const [
      { data: reg },
      { data: pay },
      { data: tkt },
      { data: notifs },
    ] = await Promise.all([
      supabase.from('registrations').select('*').eq('profile_id', user.id).maybeSingle(),
      supabase.from('payments').select('*').eq('profile_id', user.id).maybeSingle(),
      supabase.from('tickets').select('*').eq('profile_id', user.id).maybeSingle(),
      supabase.from('notifications').select('*').or(`profile_id.eq.${user.id},profile_id.is.null`).order('created_at', { ascending: false }).limit(8),
    ]);

    setRegistration(reg);
    setPayment(pay);
    setTicket(tkt);
    if (notifs) setNotifications(notifs);

    if (profile?.participant_type === 'student') {
      const [{ data: invs }, { data: comps }] = await Promise.all([
        supabase.from('invitations').select('*').eq('student_id', user.id).order('created_at', { ascending: false }),
        supabase.from('attendees').select('id, invitation_code, profiles(full_name)').eq('invited_by_student_id', user.id),
      ]);
      if (invs) setInvitations(invs);
      if (comps) setCompanions(comps);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [user, profile]);

  const maxInvites = 2;

  const handleGenerateInvite = async () => {
    if (!user || invitations.length >= maxInvites) return;
    setCreatingInvite(true);
    const code = 'BF27-' + Math.random().toString(36).substring(2, 7).toUpperCase();
    await supabase.from('invitations').insert({
      code,
      student_id: user.id,
      max_uses: 1,
    });
    setCreatingInvite(false);
    loadDashboard();
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
  };

  const handleSendTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !ticketMsg.trim()) return;
    setSendingTicket(true);
    await supabase.from('notifications').insert({
      profile_id: user.id,
      title: `Ticket de ${profile?.full_name || 'Participante'}`,
      message: ticketMsg.trim(),
      category: 'support_ticket',
    });
    setSendingTicket(false);
    setTicketMsg('');
    setTicketSent(true);
    setTicketOpen(false);
    loadDashboard();
  };

  const statusLabels: Record<string, string> = {
    awaiting_validation: 'Inscrito',
    pending: 'Inscrito',
    approved: 'Participante Confirmado',
    rejected: 'Rejeitada',
    paid: 'Pago',
    awaiting_confirmation: 'A aguardar confirmação',
  };

  return (
    <div className="min-h-screen bg-gala-gradient pt-28 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <p className="text-xs uppercase tracking-[0.25em] text-gold mb-2">Área Pessoal</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-ivory">
            Olá, {profile?.full_name || 'Participante'}
          </h1>
          <p className="text-sm text-ivory/65 mt-1">
            Categoria: <span className="text-gold">{profile?.participant_type === 'student' ? 'Aluno Finalista (9.º ano)' : 'Acompanhante'}</span>
          </p>
        </motion.div>

        {/* Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="gala-card rounded-2xl p-6">
            <div className="flex items-center gap-3 text-gold mb-3">
              <UserCheck className="w-5 h-5" />
              <span className="text-xs uppercase tracking-widest">Inscrição</span>
            </div>
            <p className="font-serif text-2xl text-ivory">
              {registration ? statusLabels[registration.status] || registration.status : 'Sem registo'}
            </p>
          </div>

          <div className="gala-card rounded-2xl p-6">
            <div className="flex items-center gap-3 text-gold mb-3">
              <CreditCard className="w-5 h-5" />
              <span className="text-xs uppercase tracking-widest">Pagamento Individual</span>
            </div>
            <p className="font-serif text-2xl text-ivory">
              {payment?.status === 'paid' || payment?.reference_code === 'PRESTACAO_3_3'
                ? 'Pago (3/3)'
                : payment?.reference_code === 'PRESTACAO_2_3'
                ? '2/3 (35 € pagos)'
                : payment?.reference_code === 'PRESTACAO_1_3'
                ? '1/3 (10 € pagos)'
                : 'Pendente (0/3)'}
            </p>
            <p className="text-xs text-ivory/60 mt-1">
              Total: {payment?.amount != null ? `${payment.amount} €` : '60 €'}
            </p>
          </div>

          <div className="gala-card rounded-2xl p-6">
            <div className="flex items-center gap-3 text-gold mb-3">
              <TicketIcon className="w-5 h-5" />
              <span className="text-xs uppercase tracking-widest">Bilhete Digital</span>
            </div>
            <p className="font-serif text-2xl text-ivory">
              {ticket ? ticket.ticket_code : 'A aguardar aprovação'}
            </p>
          </div>
        </div>

        {/* Payment Instructions (when not yet paid) */}
        {payment && payment.status !== 'paid' && (
          <div className="gala-card rounded-2xl p-6 sm:p-8 border-gold/30 space-y-4">
            <div className="flex items-center gap-2 text-gold">
              <CreditCard className="w-5 h-5" />
              <h2 className="font-serif text-2xl text-ivory">Como Efetuar o Pagamento</h2>
            </div>
            <p className="text-sm text-ivory/80 leading-relaxed">
              O pagamento é individual ({payment.amount != null ? `${payment.amount} €` : '60 €'}), dividido em 3 prestações:
              <strong> 10 €</strong> até ao último dia de fevereiro (não reembolsável, pois compromete a inscrição — a AE conta contigo!),
              <strong> 25 €</strong> até ao último dia de março e <strong>25 €</strong> até ao último dia de abril (reembolsáveis com 1 mês de antecedência).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-4 rounded-xl bg-navy-obsidian/70 border border-gold/15">
                <p className="text-gold font-semibold uppercase tracking-wider mb-1.5">MB WAY</p>
                <p className="text-sm font-medium text-ivory/90 leading-relaxed">
                  Indica o teu nome e n.º de estudante na descrição.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-navy-obsidian/70 border border-gold/15 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-gold font-semibold uppercase tracking-wider mb-1.5">Transferência</p>
                  <p className="text-ivory/75">Abre um ticket para solicitar o IBAN e enviar o comprovativo.</p>
                </div>
                <button
                  type="button"
                  onClick={() => { setTicketOpen(true); setTicketSent(false); }}
                  className="w-full py-2 rounded-lg bg-gold/15 border border-gold/40 text-gold font-semibold uppercase tracking-wider hover:bg-gold/25 transition-colors"
                >
                  Abrir Ticket
                </button>
              </div>
              <div className="p-4 rounded-xl bg-navy-obsidian/70 border border-gold/15 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-gold font-semibold uppercase tracking-wider mb-1">Presencial</p>
                  <p className="text-ivory/70">Abre um ticket para combinar o pagamento presencialmente com a organização.</p>
                </div>
                <button
                  type="button"
                  onClick={() => { setTicketOpen(!ticketOpen); setTicketSent(false); }}
                  className="w-full py-2 rounded-lg bg-gold/15 border border-gold/40 text-gold font-semibold uppercase tracking-wider hover:bg-gold/25 transition-colors"
                >
                  Abrir Ticket
                </button>
              </div>
            </div>

            {ticketSent && (
              <p className="text-xs text-emerald-300">
                Ticket enviado! A organização irá responder-te em breve nas tuas Notificações.
              </p>
            )}

            {ticketOpen && (
              <div className="mt-4 rounded-2xl bg-navy-obsidian/90 border border-gold/30 p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-gold/15 pb-3">
                  <span className="text-xs uppercase tracking-widest text-gold font-semibold">
                    Chat de Suporte — Organização
                  </span>
                  <button
                    type="button"
                    onClick={() => setTicketOpen(false)}
                    className="text-xs text-ivory/60 hover:text-gold"
                  >
                    Fechar
                  </button>
                </div>

                <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                  <div className="p-3 rounded-xl bg-navy-night border border-gold/20 text-xs text-ivory/85 max-w-[85%]">
                    <p className="text-gold font-semibold mb-1">Organização</p>
                    <p>
                      Olá! Tudo bem? Diz-nos o teu problema ou dúvida (pagamento presencial, IBAN/comprovativo, etc.) que a administração responde assim que possível ou entra em contacto contigo.
                    </p>
                  </div>

                  {[...notifications]
                    .filter((n) => n.category === 'support_ticket' || n.category === 'support_reply')
                    .reverse()
                    .map((m) => (
                      <div
                        key={m.id}
                        className={`p-3 rounded-xl text-xs max-w-[85%] ${
                          m.category === 'support_ticket'
                            ? 'ml-auto bg-gold/15 border border-gold/35 text-ivory'
                            : 'bg-navy-night border border-gold/20 text-ivory/85'
                        }`}
                      >
                        <p className="text-gold font-semibold mb-1">
                          {m.category === 'support_ticket' ? 'Tu' : 'Organização'}
                        </p>
                        <p>{m.message}</p>
                      </div>
                    ))}
                </div>

                <form onSubmit={handleSendTicket} className="flex gap-2 pt-2 border-t border-gold/15">
                  <input
                    type="text"
                    required
                    value={ticketMsg}
                    onChange={(e) => setTicketMsg(e.target.value)}
                    placeholder="Escreve a tua mensagem..."
                    className="flex-1 px-4 py-2.5 rounded-xl bg-navy-night border border-gold/25 text-ivory text-sm focus:outline-none focus:border-gold"
                  />
                  <button
                    type="submit"
                    disabled={sendingTicket}
                    className="px-5 py-2.5 rounded-xl bg-gold text-navy-obsidian text-xs font-semibold uppercase tracking-wider"
                  >
                    {sendingTicket ? 'A enviar...' : 'Enviar'}
                  </button>
                </form>
              </div>
            )}
            {notifications.filter((n) => n.category === 'support_ticket' || n.category === 'support_reply').length > 0 && (
              <div className="pt-4 border-t border-gold/15 space-y-2">
                <p className="text-xs uppercase tracking-widest text-gold">Os Meus Tickets</p>
                {notifications
                  .filter((n) => n.category === 'support_ticket' || n.category === 'support_reply')
                  .map((t) => (
                    <div key={t.id} className="p-3 rounded-xl bg-navy-obsidian/60 border border-gold/15 text-xs">
                      <span className="text-gold font-semibold">{t.title}: </span>
                      <span className="text-ivory/85">{t.message}</span>
                    </div>
                  ))}
              </div>
            )}

            <p className="text-xs text-ivory/55">
              Assim que a organização confirmar o pagamento, o teu Bilhete Digital com QR Code fica disponível aqui automaticamente.
            </p>
          </div>
        )}

        {/* Digital Ticket */}
        {ticket && profile && (
          <DigitalTicketCard ticket={ticket} fullName={profile.full_name} />
        )}

        {/* Companion Invites (Students Only) */}
        {profile?.participant_type === 'student' && (
          <div className="gala-card rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-3xl text-ivory">Gestão de Acompanhantes</h2>
                <p className="text-sm text-ivory/65">
                  Gera até {maxInvites} códigos de convite únicos para acompanhantes ({invitations.length}/{maxInvites} gerados).
                </p>
              </div>
              <button
                onClick={handleGenerateInvite}
                disabled={creatingInvite || invitations.length >= maxInvites}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gold text-navy-obsidian text-xs font-semibold uppercase tracking-wider hover:bg-gold-light transition-colors shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4" />
                {invitations.length >= maxInvites ? 'Limite Atingido (2/2)' : 'Gerar Convite'}
              </button>
            </div>

            {invitations.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {invitations.map((inv) => (
                  <div key={inv.id} className="p-4 rounded-xl bg-navy-obsidian/80 border border-gold/20 flex items-center justify-between">
                    <div>
                      <p className="font-mono text-gold text-sm">{inv.code}</p>
                      <p className="text-xs text-ivory/60 mt-0.5">
                        Utilizações: {inv.uses_count} / {inv.max_uses}
                      </p>
                    </div>
                    <button
                      onClick={() => copyCode(inv.code)}
                      className="p-2 text-ivory/70 hover:text-gold transition-colors"
                      title="Copiar código"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {companions.length > 0 && (
              <div className="pt-4 border-t border-gold/15">
                <h3 className="text-xs uppercase tracking-widest text-gold mb-3">Acompanhantes Associados</h3>
                <ul className="space-y-2 text-sm text-ivory/80">
                  {companions.map((c: any) => (
                    <li key={c.id} className="flex items-center justify-between p-3 rounded-lg bg-navy-obsidian/50">
                      <span>{c.profiles?.full_name || 'Acompanhante'}</span>
                      <span className="font-mono text-xs text-gold">{c.invitation_code}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Notifications */}
        <div className="gala-card rounded-2xl p-6 sm:p-8">
          <div className="flex items-center gap-2 text-gold mb-4">
            <Bell className="w-5 h-5" />
            <h2 className="font-serif text-2xl text-ivory">Notificações e Avisos</h2>
          </div>
          {notifications.length === 0 ? (
            <p className="text-sm text-ivory/60">Sem notificações de momento.</p>
          ) : (
            <div className="space-y-3">
              {notifications.map((n) => (
                <div key={n.id} className="p-4 rounded-xl bg-navy-obsidian/60 border border-gold/15">
                  <h4 className="text-sm font-semibold text-gold">{n.title}</h4>
                  <p className="text-sm text-ivory/80 mt-1">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Countdown */}
        <div className="pt-4">
          <CountdownTimer />
        </div>
      </div>
    </div>
  );
};
