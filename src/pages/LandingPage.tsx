import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Camera, Music, Sparkles, Utensils, Crown, Aperture, Gift, Award,
  ChevronDown, MapPin, Calendar, Clock, ArrowRight, Megaphone
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { EventContentItem, EventSettings, FaqItem, NotificationItem } from '@/types/database';
import { CountdownTimer } from '@/components/CountdownTimer';
import { GoldParticles } from '@/components/GoldParticles';

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  Camera, Music, Sparkles, Utensils, Crown, Aperture, Gift, Award,
};

const DEFAULT_EXPERIENCES: EventContentItem[] = [
  { id: '1', section_key: 'experience', title: 'Fotógrafo profissional', description: 'Registo dos melhores momentos da noite, com fotografias individuais e de grupo.', time_label: null, icon_name: 'Camera', is_active: true, sort_order: 1 },
  { id: '2', section_key: 'experience', title: 'DJ e música', description: 'Música durante toda a noite, com diferentes estilos e ambiente de festa.', time_label: null, icon_name: 'Music', is_active: true, sort_order: 2 },
  { id: '3', section_key: 'experience', title: 'Pista de dança', description: 'Um espaço preparado para celebrar o fim desta etapa.', time_label: null, icon_name: 'Sparkles', is_active: true, sort_order: 3 },
  { id: '4', section_key: 'experience', title: 'Jantar e catering', description: 'Uma experiência gastronómica preparada para os participantes.', time_label: null, icon_name: 'Utensils', is_active: true, sort_order: 4 },
  { id: '5', section_key: 'experience', title: 'Decoração de gala', description: 'Um ambiente elegante, com iluminação e decoração temática.', time_label: null, icon_name: 'Crown', is_active: true, sort_order: 5 },
  { id: '6', section_key: 'experience', title: 'Sessão fotográfica', description: 'Espaço dedicado a fotografias individuais, de amigos e de turma.', time_label: null, icon_name: 'Aperture', is_active: true, sort_order: 6 },
  { id: '7', section_key: 'experience', title: 'Surpresas especiais', description: 'Momentos e atividades preparados especialmente para os finalistas.', time_label: null, icon_name: 'Gift', is_active: true, sort_order: 7 },
  { id: '8', section_key: 'experience', title: 'Animação contínua', description: 'Momentos especiais preparados para celebrar o fim desta etapa até de madrugada.', time_label: null, icon_name: 'Award', is_active: true, sort_order: 8 },
];

const DEFAULT_PROGRAM: EventContentItem[] = [
  { id: 'p1', section_key: 'program', title: 'Receção dos convidados', description: null, time_label: '18:30', icon_name: null, is_active: true, sort_order: 1 },
  { id: 'p2', section_key: 'program', title: 'Bebida de boas-vindas (sem álcool)', description: null, time_label: 'Por anunciar', icon_name: null, is_active: true, sort_order: 2 },
  { id: 'p3', section_key: 'program', title: 'Sessão fotográfica', description: null, time_label: 'Por anunciar', icon_name: null, is_active: true, sort_order: 3 },
  { id: 'p4', section_key: 'program', title: 'Jantar', description: null, time_label: 'Por anunciar', icon_name: null, is_active: true, sort_order: 4 },
  { id: 'p5', section_key: 'program', title: 'Discursos e agradecimentos', description: null, time_label: 'Por anunciar', icon_name: null, is_active: true, sort_order: 5 },
  { id: 'p6', section_key: 'program', title: 'Abertura da pista de dança', description: null, time_label: 'Por anunciar', icon_name: null, is_active: true, sort_order: 6 },
  { id: 'p7', section_key: 'program', title: 'Festa e animação', description: null, time_label: 'Até às 04:00', icon_name: null, is_active: true, sort_order: 7 },
];

const DEFAULT_FAQS: FaqItem[] = [
  { id: 'f1', question: 'Quem pode participar?', answer: 'Todos os alunos finalistas do 9.º ano da Escola Secundária D. Afonso Sanches, bem como os respetivos acompanhantes devidamente convidados e registados.', is_active: true, sort_order: 1 },
  { id: 'f2', question: 'Posso levar um acompanhante?', answer: 'Sim, cada aluno pode gerar um código de convite único na sua área pessoal para o seu acompanhante, sujeito ao limite definido pela organização.', is_active: true, sort_order: 2 },
  { id: 'f3', question: 'Como faço a inscrição?', answer: 'Basta clicar em "Inscrever-me", escolher o tipo de conta (Aluno ou Acompanhante), preencher os dados e aguardar a validação da organização.', is_active: true, sort_order: 3 },
  { id: 'f4', question: 'Como funciona o pagamento?', answer: 'Os pagamentos são individuais por participante e podem ser efetuados por MB WAY, transferência bancária ou presencialmente após validação da inscrição.', is_active: true, sort_order: 4 },
  { id: 'f5', question: 'Quanto custa a inscrição?', answer: 'O valor da inscrição para alunos é de 60 €.', is_active: true, sort_order: 5 },
  { id: 'f6', question: 'Qual é o preço dos acompanhantes?', answer: 'O preço dos acompanhantes é independente do preço dos alunos e encontra-se atualmente "Preço a anunciar" até definição final pela administração.', is_active: true, sort_order: 6 },
  { id: 'f7', question: 'Como recebo o meu bilhete?', answer: 'Assim que a inscrição for aprovada e o pagamento confirmado, o bilhete digital com QR Code fica disponível na tua área pessoal para consulta e download em PDF.', is_active: true, sort_order: 7 },
  { id: 'f8', question: 'Qual é o dress code?', answer: 'O dress code oficial será anunciado brevemente pela comissão de finalistas.', is_active: true, sort_order: 8 },
];

export const LandingPage: React.FC = () => {
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [experiences, setExperiences] = useState<EventContentItem[]>(DEFAULT_EXPERIENCES);
  const [program, setProgram] = useState<EventContentItem[]>(DEFAULT_PROGRAM);
  const [faqs, setFaqs] = useState<FaqItem[]>(DEFAULT_FAQS);
  const [announcements, setAnnouncements] = useState<NotificationItem[]>([]);
  const [openFaq, setOpenFaq] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      const [
        { data: sData },
        { data: cData },
        { data: fData },
        { data: aData },
      ] = await Promise.all([
        supabase.from('event_settings').select('*').eq('id', 1).maybeSingle(),
        supabase.from('event_content').select('*').eq('is_active', true).order('sort_order'),
        supabase.from('faqs').select('*').eq('is_active', true).order('sort_order'),
        supabase.from('notifications').select('*').eq('is_announcement', true).order('created_at', { ascending: false }).limit(3),
      ]);

      if (sData) setSettings(sData);
      if (cData && cData.length > 0) {
        const exps = cData.filter((i) => i.section_key === 'experience');
        const prog = cData.filter((i) => i.section_key === 'program');
        if (exps.length > 0) setExperiences(exps);
        if (prog.length > 0) setProgram(prog);
      }
      if (fData && fData.length > 0) setFaqs(fData);
      if (aData) setAnnouncements(aData);
    };
    loadData();
  }, []);

  const studentPrice = settings?.student_price ?? 60;
  const companionPriceLabel = `${Number(settings?.companion_price ?? 60).toFixed(0)} €`;

  return (
    <div className="min-h-screen bg-navy-obsidian text-ivory overflow-x-hidden">
      {/* 4.1 HERO SECTION */}
      <section className="relative min-h-screen flex items-center justify-center pt-20 overflow-hidden bg-gala-gradient">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25 scale-105"
          style={{
            backgroundImage:
              'url("https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1920&q=80")',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-navy-deep/70 via-navy-night/80 to-navy-obsidian" />
        <GoldParticles />

        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 text-center py-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-gold/40 bg-navy-deep/60 text-gold text-xs uppercase tracking-[0.25em] mb-8"
          >
            <span>9.º Ano · Escola Secundária D. Afonso Sanches</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.15 }}
            className="font-serif text-5xl sm:text-7xl md:text-8xl font-semibold tracking-wide text-ivory leading-[1.05]"
          >
            BAILE DE <span className="text-gold italic font-normal">FINALISTAS</span>
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.35 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-4 sm:gap-8 text-sm sm:text-base tracking-[0.2em] uppercase text-ivory/85"
          >
            <span className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-gold" />9 JUNHO 2027
            </span>
            <span className="hidden sm:inline text-gold/50">•</span>
            <span className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-gold" />AQUÁRIO — VILA DO CONDE
            </span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link
              to="/inscricao"
              className="w-full sm:w-auto px-8 py-4 rounded-xl bg-gold text-navy-obsidian font-semibold text-xs uppercase tracking-[0.2em] hover:bg-gold-light transition-all shadow-xl shadow-gold/15 flex items-center justify-center gap-2"
            >
              Garantir a Minha Inscrição
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#nossa-noite"
              className="w-full sm:w-auto px-8 py-4 rounded-xl border border-gold/40 text-ivory text-xs uppercase tracking-[0.2em] hover:bg-gold/10 transition-all"
            >
              Descobrir o Evento
            </a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.1, duration: 1 }}
            className="mt-16 flex flex-col items-center gap-2 text-ivory/50"
          >
            <span className="text-[10px] uppercase tracking-[0.3em]">Scroll</span>
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 1.8, repeat: Infinity }}
              className="w-px h-10 bg-gradient-to-b from-gold to-transparent"
            />
          </motion.div>
        </div>
      </section>

      {/* ANNOUNCEMENTS BANNER (IF ANY) */}
      {announcements.length > 0 && (
        <section className="bg-navy-deep border-y border-gold/25 py-4">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-3 text-sm text-ivory/90">
            <Megaphone className="w-4 h-4 text-gold shrink-0" />
            <p>
              <strong className="text-gold">{announcements[0].title}:</strong> {announcements[0].message}
            </p>
          </div>
        </section>
      )}

      {/* 4.2 COUNTDOWN */}
      <section className="py-24 bg-navy-obsidian relative">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center">
          <p className="text-xs uppercase tracking-[0.3em] text-gold mb-3">Contagem Decrescente</p>
          <h2 className="font-serif text-3xl sm:text-5xl text-ivory mb-12">
            Faltam apenas alguns momentos para a grande noite
          </h2>
          <CountdownTimer targetDateIso={settings?.event_date || '2027-06-09T20:00:00+01:00'} />
        </div>
      </section>

      {/* 4.3 A NOSSA NOITE */}
      <section id="nossa-noite" className="py-24 bg-navy-night border-y border-gold/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
          >
            <p className="text-xs uppercase tracking-[0.3em] text-gold mb-4">A Nossa Noite</p>
            <h2 className="font-serif text-4xl sm:text-5xl text-ivory mb-8">
              Uma etapa termina. Uma nova história começa.
            </h2>
            <div className="space-y-5 text-base sm:text-lg text-ivory/80 leading-relaxed font-light">
              <p>
                Depois de tantos momentos, amizades, desafios e memórias, chegou a altura de celebrar tudo aquilo que vivemos.
              </p>
              <p>
                Uma noite para esquecer as preocupações, celebrar as conquistas e criar memórias que vão ficar connosco para sempre.
              </p>
              <p className="font-serif italic text-2xl text-gold pt-2">
                Porque algumas noites merecem ser inesquecíveis.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 4.4 O QUE TE ESPERA */}
      <section id="experiencias" className="py-24 bg-navy-obsidian">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <p className="text-xs uppercase tracking-[0.3em] text-gold mb-3">Experiência de Gala</p>
            <h2 className="font-serif text-4xl sm:text-5xl text-ivory">O Que Te Espera</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {experiences.map((item, idx) => {
              const IconComp = (item.icon_name && ICON_MAP[item.icon_name]) || Sparkles;
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: idx * 0.06 }}
                  whileHover={{ y: -4 }}
                  className="gala-card rounded-2xl p-6 transition-all"
                >
                  <div className="w-12 h-12 rounded-xl bg-gold/10 border border-gold/30 flex items-center justify-center text-gold mb-5">
                    <IconComp className="w-5 h-5" />
                  </div>
                  <h3 className="font-serif text-2xl text-ivory mb-2">{item.title}</h3>
                  <p className="text-sm text-ivory/70 leading-relaxed">{item.description}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4.5 PROGRAMA DA NOITE */}
      <section id="programa" className="py-24 bg-navy-night border-y border-gold/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <p className="text-xs uppercase tracking-[0.3em] text-gold mb-3">Alinhamento</p>
            <h2 className="font-serif text-4xl sm:text-5xl text-ivory">Programa da Noite</h2>
            <p className="mt-3 text-sm text-ivory/60">
              Dress Code: <span className="text-gold">{settings?.dress_code || 'Por anunciar'}</span> · Horário:{' '}
              <span className="text-gold">{settings?.schedule_text && settings.schedule_text !== 'Por anunciar' ? settings.schedule_text : '18:30 às 04:00'}</span>
            </p>
          </div>

          <div className="relative border-l border-gold/30 ml-4 sm:ml-8 space-y-8">
            {program.map((step, idx) => (
              <motion.div
                key={step.id}
                initial={{ opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: idx * 0.05 }}
                className="relative pl-8 sm:pl-10"
              >
                <span className="absolute -left-[9px] top-1.5 w-4 h-4 rounded-full bg-navy-obsidian border-2 border-gold" />
                <div className="gala-card rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-mono text-gold/80">0{idx + 1}</span>
                    <h3 className="font-serif text-2xl text-ivory">{step.title}</h3>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-gold bg-gold/10 px-3 py-1.5 rounded-full border border-gold/25 self-start sm:self-center">
                    <Clock className="w-3.5 h-3.5" />
                    {step.time_label || 'Por anunciar'}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 4.6 LOCALIZAÇÃO */}
      <section className="py-24 bg-navy-obsidian">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-gold mb-3">Localização</p>
              <h2 className="font-serif text-4xl sm:text-5xl text-ivory mb-6">
                {settings?.venue_name || 'Aquário — Vila do Conde'}
              </h2>
              <p className="text-ivory/75 leading-relaxed mb-6">
                Um espaço emblemático preparado para receber os finalistas do 9.º ano da Escola Secundária D. Afonso Sanches numa noite de gala memorável.
              </p>
              <div className="space-y-3 text-sm text-ivory/80">
                <p><strong className="text-gold">Horário:</strong> 18:30 às 04:00</p>
                <p><strong className="text-gold">Local:</strong> Aquário — Vila do Conde</p>
                <p><strong className="text-gold">Estacionamento:</strong> Disponível nas imediações.</p>
                <a
                  href="https://maps.app.goo.gl/1oGfZ73AKykHgW2dA"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 mt-2 px-5 py-2.5 rounded-xl bg-gold text-navy-obsidian text-xs font-semibold uppercase tracking-wider hover:bg-gold-light transition-colors"
                >
                  <MapPin className="w-4 h-4" />
                  Abrir Localização no Google Maps
                </a>
              </div>
            </div>
            <div className="gala-card rounded-2xl overflow-hidden h-80 border border-gold/25">
              <iframe
                title="Mapa Aquário Vila do Conde"
                src="https://maps.google.com/maps?q=Aqu%C3%A1rio%20Vila%20do%20Conde&t=&z=16&ie=UTF8&iwloc=&output=embed"
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 4.7 PREÇOS E INSCRIÇÕES */}
      <section id="precos" className="py-24 bg-navy-night border-y border-gold/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <p className="text-xs uppercase tracking-[0.3em] text-gold mb-3">Participação</p>
            <h2 className="font-serif text-4xl sm:text-5xl text-ivory">Preços e Inscrições</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <motion.div
              whileHover={{ y: -4 }}
              className="gala-card rounded-2xl p-8 flex flex-col justify-between border-gold/40"
            >
              <div>
                <span className="text-xs uppercase tracking-[0.25em] text-gold">Categoria 01</span>
                <h3 className="font-serif text-3xl text-ivory mt-2">Alunos</h3>
                <div className="my-6">
                  <span className="font-serif text-5xl text-gold-gradient font-semibold">{studentPrice} €</span>
                  <span className="text-sm text-ivory/60 ml-2">por participante</span>
                </div>
                <p className="text-sm text-ivory/75 leading-relaxed">
                  Inscrição individual para alunos do 9.º ano da Escola Secundária D. Afonso Sanches, com acesso completo ao jantar, festa e bilhete digital com QR Code.
                </p>
                <div className="mt-4 p-3.5 rounded-xl bg-navy-obsidian/60 border border-gold/20 text-xs text-ivory/80 space-y-1">
                  <p className="text-gold font-semibold uppercase tracking-wider mb-1">Plano de Prestações</p>
                  <p>• <strong>1.ª (10 €):</strong> até ao último dia de fevereiro <em>(não reembolsável)</em></p>
                  <p>• <strong>2.ª (25 €):</strong> até ao último dia de março <em>(reembolsável c/ 1 mês de antecedência)</em></p>
                  <p>• <strong>3.ª (25 €):</strong> até ao último dia de abril <em>(reembolsável c/ 1 mês de antecedência)</em></p>
                </div>
              </div>
              <Link
                to="/inscricao?tipo=student"
                className="mt-8 w-full py-3.5 rounded-xl bg-gold text-navy-obsidian font-semibold text-xs uppercase tracking-[0.2em] text-center hover:bg-gold-light transition-colors"
              >
                Inscrever-me
              </Link>
            </motion.div>

            <motion.div
              whileHover={{ y: -4 }}
              className="gala-card rounded-2xl p-8 flex flex-col justify-between"
            >
              <div>
                <span className="text-xs uppercase tracking-[0.25em] text-gold">Categoria 02</span>
                <h3 className="font-serif text-3xl text-ivory mt-2">Acompanhantes</h3>
                <div className="my-6">
                  <span className="font-serif text-5xl text-gold-gradient font-semibold">{companionPriceLabel}</span>
                  <span className="text-sm text-ivory/60 ml-2">por participante</span>
                </div>
                <p className="text-sm text-ivory/75 leading-relaxed">
                  Os acompanhantes realizam inscrição independente através de um código de convite gerado por um aluno.
                </p>
                <div className="mt-4 p-3.5 rounded-xl bg-navy-obsidian/60 border border-gold/20 text-xs text-ivory/80 space-y-1">
                  <p className="text-gold font-semibold uppercase tracking-wider mb-1">Plano de Prestações</p>
                  <p>• <strong>1.ª (10 €):</strong> até ao último dia de fevereiro <em>(não reembolsável)</em></p>
                  <p>• <strong>2.ª (25 €):</strong> até ao último dia de março <em>(reembolsável c/ 1 mês de antecedência)</em></p>
                  <p>• <strong>3.ª (25 €):</strong> até ao último dia de abril <em>(reembolsável c/ 1 mês de antecedência)</em></p>
                </div>
              </div>
              <Link
                to="/inscricao?tipo=companion"
                className="mt-8 w-full py-3.5 rounded-xl border border-gold/40 text-gold font-semibold text-xs uppercase tracking-[0.2em] text-center hover:bg-gold/10 transition-colors"
              >
                Tenho Código de Convite
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 4.8 FAQ */}
      <section id="faq" className="py-24 bg-navy-obsidian">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <p className="text-xs uppercase tracking-[0.3em] text-gold mb-3">Esclarecimentos</p>
            <h2 className="font-serif text-4xl sm:text-5xl text-ivory">Perguntas Frequentes</h2>
          </div>

          <div className="space-y-4">
            {faqs.map((faq) => {
              const isOpen = openFaq === faq.id;
              return (
                <div key={faq.id} className="gala-card rounded-xl overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                    className="w-full px-6 py-5 text-left flex items-center justify-between gap-4"
                  >
                    <span className="font-serif text-xl text-ivory">{faq.question}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-gold shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="px-6 pb-5 text-sm text-ivory/75 leading-relaxed"
                      >
                        {faq.answer}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
