import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Users, CreditCard, Settings, Check, X, Download, Ticket, Search } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { EventSettings } from '@/types/database';

export const AdminDashboardPage: React.FC = () => {
  const [tab, setTab] = useState<'overview' | 'participants' | 'payments' | 'tickets' | 'settings'>('overview');
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [search, setSearch] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  const loadAll = async () => {
    const [{ data: regs }, { data: pays }, { data: sets }, { data: tks }] = await Promise.all([
      supabase
        .from('registrations')
        .select('*, profiles!registrations_profile_id_fkey(full_name, email, phone, participant_type)')
        .order('created_at', { ascending: false }),
      supabase
        .from('payments')
        .select('*, profiles!payments_profile_id_fkey(full_name, email, participant_type)')
        .order('created_at', { ascending: false }),
      supabase.from('event_settings').select('*').eq('id', 1).maybeSingle(),
      supabase
        .from('notifications')
        .select('*')
        .in('category', ['support_ticket', 'support_reply'])
        .order('created_at', { ascending: true }),
    ]);

    if (regs) setRegistrations(regs);
    if (pays) setPayments(pays);
    if (sets) setSettings(sets);
    if (tks) setTickets(tks);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const studentsCount = registrations.filter((r) => r.participant_type === 'student').length;
  const companionsCount = registrations.filter((r) => r.participant_type === 'companion').length;
  const studentRevenue = payments
    .filter((p) => p.participant_type === 'student' && p.status === 'paid')
    .reduce((acc, p) => acc + Number(p.amount || 0), 0);
  const companionRevenue = payments
    .filter((p) => p.participant_type === 'companion' && p.status === 'paid')
    .reduce((acc, p) => acc + Number(p.amount || 0), 0);

  const chartData = [
    { name: 'Alunos', Inscritos: studentsCount, Receita: studentRevenue },
    { name: 'Acompanhantes', Inscritos: companionsCount, Receita: companionRevenue },
  ];

  const logAudit = async (action: string, targetTable: string, targetId?: string, details?: Record<string, any>) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from('audit_logs').insert({
      actor_id: user.id,
      action,
      target_table: targetTable,
      target_id: targetId || null,
      details: details || null,
    });
  };

  const handleRegistrationStatus = async (id: string, status: 'approved' | 'rejected') => {
    await supabase.from('registrations').update({ status, reviewed_at: new Date().toISOString() }).eq('id', id);
    if (status === 'approved') {
      const pay = payments.find((p) => p.registration_id === id);
      if (pay?.status === 'paid') {
        await supabase.rpc('issue_ticket_for_registration', { p_registration_id: id });
      }
    }
    await logAudit(`registration_${status}`, 'registrations', id, { status });
    loadAll();
  };

  const handleConfirmInstallment = async (payment: any, step: 1 | 2 | 3) => {
    if (step < 3) {
      await supabase
        .from('payments')
        .update({
          status: 'awaiting_confirmation',
          reference_code: `PRESTACAO_${step}_3`,
        })
        .eq('id', payment.id);
    } else {
      await supabase
        .from('payments')
        .update({
          status: 'paid',
          reference_code: 'PRESTACAO_3_3',
          confirmed_at: new Date().toISOString(),
        })
        .eq('id', payment.id);
      const { error: ticketErr } = await supabase.rpc('issue_ticket_for_registration', {
        p_registration_id: payment.registration_id,
      });
      if (ticketErr) {
        alert('Erro ao emitir bilhete: ' + ticketErr.message);
      }
    }
    await logAudit(`confirm_installment_${step}`, 'payments', payment.id, { step });
    loadAll();
  };

  const handleExportCsv = () => {
    const headers = ['Nome', 'Email', 'Categoria', 'Valor', 'Estado'];
    const rows = payments.map((p) => [
      p.profiles?.full_name || '',
      p.profiles?.email || '',
      p.participant_type,
      p.amount ?? 'Por anunciar',
      p.status,
    ]);
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pagamentos-baile-2027.csv';
    a.click();
  };

  const handleReplyTicket = async (ticket: any) => {
    const msg = replyText[ticket.id]?.trim();
    if (!msg || !ticket.profile_id) return;
    await supabase.from('notifications').insert({
      profile_id: ticket.profile_id,
      title: 'Resposta da Organização',
      message: msg,
      category: 'support_reply',
    });
    setReplyText((prev) => ({ ...prev, [ticket.id]: '' }));
    loadAll();
  };

  const handleCloseTicket = async (profileId: string) => {
    await supabase
      .from('notifications')
      .delete()
      .eq('profile_id', profileId)
      .in('category', ['support_ticket', 'support_reply']);
    loadAll();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSavingSettings(true);
    await supabase
      .from('event_settings')
      .update({
        student_price: settings.student_price,
        companion_price: settings.companion_price,
        schedule_text: settings.schedule_text,
        dress_code: settings.dress_code,
        venue_name: settings.venue_name,
        registrations_open: settings.registrations_open,
      })
      .eq('id', 1);
    setSavingSettings(false);
    loadAll();
  };

  const filteredRegs = registrations.filter(
    (r) =>
      r.profiles?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      r.profiles?.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gala-gradient pt-28 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-gold">Administração</p>
            <h1 className="font-serif text-4xl text-ivory">Painel de Controlo</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'overview', label: 'Visão Geral' },
              { id: 'participants', label: 'Participantes' },
              { id: 'payments', label: 'Pagamentos' },
              { id: 'tickets', label: `Tickets (${tickets.length})` },
              { id: 'settings', label: 'Preços e Evento' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as any)}
                className={`px-4 py-2 rounded-xl text-xs uppercase tracking-wider transition-colors ${
                  tab === t.id ? 'bg-gold text-navy-obsidian font-semibold' : 'gala-card text-ivory/80 hover:text-gold'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="gala-card rounded-2xl p-6">
                <span className="text-xs uppercase tracking-widest text-gold">Alunos Inscritos</span>
                <p className="font-serif text-4xl text-ivory mt-2">{studentsCount}</p>
              </div>
              <div className="gala-card rounded-2xl p-6">
                <span className="text-xs uppercase tracking-widest text-gold">Acompanhantes</span>
                <p className="font-serif text-4xl text-ivory mt-2">{companionsCount}</p>
              </div>
              <div className="gala-card rounded-2xl p-6">
                <span className="text-xs uppercase tracking-widest text-gold">Receita Alunos</span>
                <p className="font-serif text-4xl text-ivory mt-2">{studentRevenue.toFixed(0)} €</p>
              </div>
              <div className="gala-card rounded-2xl p-6">
                <span className="text-xs uppercase tracking-widest text-gold">Receita Acompanhantes</span>
                <p className="font-serif text-4xl text-ivory mt-2">{companionRevenue.toFixed(0)} €</p>
              </div>
            </div>

            <div className="gala-card rounded-2xl p-6 h-80">
              <h3 className="font-serif text-2xl text-ivory mb-4">Distribuição por Categoria</h3>
              <ResponsiveContainer width="100%" height="85%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" stroke="#C8A45D" />
                  <YAxis stroke="#F5F3EF" />
                  <Tooltip contentStyle={{ backgroundColor: '#0B1424', borderColor: '#C8A45D' }} />
                  <Bar dataKey="Inscritos" fill="#C8A45D" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {tab === 'participants' && (
          <div className="gala-card rounded-2xl p-6 space-y-6">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-gold/70 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Pesquisar por nome ou email..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-navy-obsidian/80 border border-gold/25 text-ivory text-sm"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wider text-gold border-b border-gold/20">
                  <tr>
                    <th className="py-3 px-4">Nome</th>
                    <th className="py-3 px-4">Categoria</th>
                    <th className="py-3 px-4">Estado</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gold/10">
                  {filteredRegs.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3.5 px-4">
                        <p className="text-ivory font-medium">{r.profiles?.full_name}</p>
                        <p className="text-xs text-ivory/55">{r.profiles?.email}</p>
                      </td>
                      <td className="py-3.5 px-4 text-gold">
                        {r.participant_type === 'student' ? 'Aluno' : 'Acompanhante'}
                      </td>
                      <td className="py-3.5 px-4">{r.status}</td>
                      <td className="py-3.5 px-4 text-right space-x-2">
                        <button
                          onClick={() => handleRegistrationStatus(r.id, 'approved')}
                          className="p-2 rounded-lg bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                          title="Aprovar"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleRegistrationStatus(r.id, 'rejected')}
                          className="p-2 rounded-lg bg-red-500/15 text-red-300 hover:bg-red-500/25"
                          title="Rejeitar"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'payments' && (
          <div className="gala-card rounded-2xl p-6 space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="font-serif text-2xl text-ivory">Pagamentos Individuais</h2>
              <button
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gold/40 text-gold text-xs uppercase tracking-wider hover:bg-gold/10"
              >
                <Download className="w-4 h-4" /> Exportar CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wider text-gold border-b border-gold/20">
                  <tr>
                    <th className="py-3 px-4">Participante</th>
                    <th className="py-3 px-4">Categoria</th>
                    <th className="py-3 px-4">Valor</th>
                    <th className="py-3 px-4">Estado</th>
                    <th className="py-3 px-4 text-right">Confirmar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gold/10">
                  {payments.map((p) => {
                    const stepDone =
                      p.status === 'paid' || p.reference_code === 'PRESTACAO_3_3'
                        ? 3
                        : p.reference_code === 'PRESTACAO_2_3'
                        ? 2
                        : p.reference_code === 'PRESTACAO_1_3'
                        ? 1
                        : 0;
                    return (
                      <tr key={p.id}>
                        <td className="py-3.5 px-4 text-ivory">{p.profiles?.full_name}</td>
                        <td className="py-3.5 px-4 text-gold">{p.participant_type === 'student' ? 'Aluno' : 'Acompanhante'}</td>
                        <td className="py-3.5 px-4">{p.amount != null ? `${p.amount} €` : '60 €'}</td>
                        <td className="py-3.5 px-4">
                          {stepDone === 3 ? 'Pago (3/3)' : stepDone === 2 ? '2/3 (35 €)' : stepDone === 1 ? '1/3 (10 €)' : 'Pendente (0/3)'}
                          {stepDone === 3 && (
                            <button
                              onClick={() => handleConfirmInstallment(p, 3)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gold/40 text-gold text-xs font-semibold hover:bg-gold/10"
                            >
                              <Ticket className="w-3.5 h-3.5" /> Emitir Bilhete
                            </button>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-1.5">
                          {stepDone === 0 && (
                            <button
                              onClick={() => handleConfirmInstallment(p, 1)}
                              className="px-3 py-1.5 rounded-lg bg-gold/20 border border-gold/40 text-gold text-xs font-semibold"
                            >
                              1.ª (10 €)
                            </button>
                          )}
                          {stepDone === 1 && (
                            <button
                              onClick={() => handleConfirmInstallment(p, 2)}
                              className="px-3 py-1.5 rounded-lg bg-gold/20 border border-gold/40 text-gold text-xs font-semibold"
                            >
                              2.ª (25 €)
                            </button>
                          )}
                          {stepDone === 2 && (
                            <button
                              onClick={() => handleConfirmInstallment(p, 3)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold text-navy-obsidian text-xs font-semibold"
                            >
                              <Ticket className="w-3.5 h-3.5" /> 3.ª (25 €) & Emitir Bilhete
                            </button>
                          )}
                          {stepDone === 3 && (
                            <button
                              onClick={() => handleConfirmInstallment(p, 3)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gold/40 text-gold text-xs font-semibold hover:bg-gold/10"
                            >
                              <Ticket className="w-3.5 h-3.5" /> Emitir Bilhete
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'tickets' && (
          <div className="gala-card rounded-2xl p-6 space-y-4">
            <h2 className="font-serif text-2xl text-ivory">Tickets / Chat com Participantes</h2>
            {tickets.length === 0 ? (
              <p className="text-sm text-ivory/60">Sem tickets abertos de momento.</p>
            ) : (
              <div className="space-y-6">
                {Array.from(new Set(tickets.map((t) => t.profile_id).filter(Boolean))).map((pid) => {
                  const sender = registrations.find((r) => r.profile_id === pid)?.profiles;
                  const thread = tickets.filter((t) => t.profile_id === pid);
                  return (
                    <div key={pid} className="p-5 rounded-xl bg-navy-obsidian/80 border border-gold/25 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gold/15 pb-3">
                        <div>
                          <p className="text-sm font-semibold text-gold">{sender?.full_name || 'Participante'}</p>
                          <p className="text-xs text-ivory/55">{sender?.email || ''}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-ivory/50">{thread.length} mensagens</span>
                          <button
                            type="button"
                            onClick={() => handleCloseTicket(pid)}
                            className="px-3 py-1.5 rounded-lg bg-red-500/15 border border-red-500/30 text-red-300 text-xs font-semibold hover:bg-red-500/25 transition-colors"
                          >
                            Fechar Ticket
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                        {thread.map((m) => (
                          <div
                            key={m.id}
                            className={`p-3 rounded-xl text-xs max-w-[85%] ${
                              m.category === 'support_reply'
                                ? 'ml-auto bg-gold/15 border border-gold/35 text-ivory'
                                : 'bg-navy-night border border-gold/20 text-ivory/85'
                            }`}
                          >
                            <p className="text-gold font-semibold mb-1">
                              {m.category === 'support_reply' ? 'Organização (Tu)' : sender?.full_name || 'Participante'}
                            </p>
                            <p>{m.message}</p>
                          </div>
                        ))}
                      </div>

                      <div className="flex gap-2 pt-2 border-t border-gold/15">
                        <input
                          type="text"
                          value={replyText[pid] || ''}
                          onChange={(e) => setReplyText((prev) => ({ ...prev, [pid]: e.target.value }))}
                          placeholder="Escrever resposta..."
                          className="flex-1 px-3 py-2 rounded-lg bg-navy-night border border-gold/25 text-ivory text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => handleReplyTicket({ id: pid, profile_id: pid })}
                          className="px-4 py-2 rounded-lg bg-gold text-navy-obsidian text-xs font-semibold uppercase tracking-wider"
                        >
                          Responder
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'settings' && settings && (
          <form onSubmit={handleSaveSettings} className="gala-card rounded-2xl p-6 sm:p-8 space-y-6 max-w-2xl">
            <h2 className="font-serif text-3xl text-ivory">Configurações de Preços e Evento</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-ivory/70 mb-1.5">Preço de Aluno (€)</label>
                <input
                  type="number"
                  step="0.01"
                  value={settings.student_price}
                  onChange={(e) => setSettings({ ...settings, student_price: Number(e.target.value) })}
                  className="w-full px-4 py-3 rounded-xl bg-navy-obsidian/80 border border-gold/25 text-ivory text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-ivory/70 mb-1.5">
                  Preço de Acompanhante (€ — vazio = Por anunciar)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={settings.companion_price ?? ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      companion_price: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  placeholder="Por anunciar"
                  className="w-full px-4 py-3 rounded-xl bg-navy-obsidian/80 border border-gold/25 text-ivory text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-ivory/70 mb-1.5">Horário</label>
                <input
                  type="text"
                  value={settings.schedule_text}
                  onChange={(e) => setSettings({ ...settings, schedule_text: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-navy-obsidian/80 border border-gold/25 text-ivory text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-ivory/70 mb-1.5">Dress Code</label>
                <input
                  type="text"
                  value={settings.dress_code}
                  onChange={(e) => setSettings({ ...settings, dress_code: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-navy-obsidian/80 border border-gold/25 text-ivory text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingSettings}
              className="px-8 py-3.5 rounded-xl bg-gold text-navy-obsidian font-semibold text-xs uppercase tracking-[0.2em]"
            >
              {savingSettings ? 'A guardar...' : 'Guardar Alterações'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
