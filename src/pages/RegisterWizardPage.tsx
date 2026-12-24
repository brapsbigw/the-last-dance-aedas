import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { GraduationCap, Users, CheckCircle2, AlertCircle, ArrowLeft, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { EventSettings, ParticipantType } from '@/types/database';

export const RegisterWizardPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialType = (searchParams.get('tipo') as ParticipantType) || 'student';

  const [step, setStep] = useState(1);
  const [participantType, setParticipantType] = useState<ParticipantType>(initialType);
  const [settings, setSettings] = useState<EventSettings | null>(null);

  // Form fields
  const [fullName, setFullName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [studentNumber, setStudentNumber] = useState('');
  const [className, setClassName] = useState('');
  const [invitationCode, setInvitationCode] = useState('');
  const [dietaryRestrictions, setDietaryRestrictions] = useState('');

  // Consents
  const [gdprConsent, setGdprConsent] = useState(false);
  const [guardianConsent, setGuardianConsent] = useState(false);
  const [photoConsent, setPhotoConsent] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    supabase.from('event_settings').select('*').eq('id', 1).maybeSingle().then(({ data }) => {
      if (data) setSettings(data);
    });
  }, []);

  const individualPrice =
    participantType === 'student'
      ? `${settings?.student_price ?? 60} €`
      : settings?.companion_price != null
      ? `${Number(settings.companion_price).toFixed(0)} €`
      : 'Preço a anunciar';

  const validateStep2 = () => {
    if (!fullName.trim() || !birthDate || !email.trim() || !phone.trim() || !password) {
      setError('Preenche todos os campos obrigatórios.');
      return false;
    }
    if (password.length < 8) {
      setError('A palavra-passe deve ter pelo menos 8 caracteres.');
      return false;
    }
    if (password !== confirmPassword) {
      setError('As palavras-passe não coincidem.');
      return false;
    }
    if (participantType === 'student' && !studentNumber.trim()) {
      setError('O número de estudante é obrigatório.');
      return false;
    }
    if (participantType === 'companion' && !invitationCode.trim()) {
      setError('O código de convite é obrigatório para acompanhantes.');
      return false;
    }
    setError(null);
    return true;
  };

  const handleCompleteRegistration = async () => {
    if (!gdprConsent || !guardianConsent) {
      setError('É obrigatório aceitar a Política de Privacidade e a autorização do Encarregado de Educação.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // 1. Validate invitation code if companion
      let invitingStudentId: string | null = null;
      if (participantType === 'companion') {
        const { data: inv, error: invErr } = await supabase
          .from('invitations')
          .select('*')
          .eq('code', invitationCode.trim().toUpperCase())
          .eq('is_active', true)
          .maybeSingle();

        if (invErr || !inv || inv.uses_count >= inv.max_uses) {
          throw new Error('Código de convite inválido, expirado ou já utilizado.');
        }
        invitingStudentId = inv.student_id;
      }

      // 2. Create Supabase Auth user
      const { data: authData, error: signUpErr } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/entrar`,
          data: { full_name: fullName.trim(), participant_type: participantType },
        },
      });

      if (signUpErr || !authData.user) {
        throw new Error(signUpErr?.message || 'Não foi possível criar a conta.');
      }

      const uid = authData.user.id;

      // 3. Complete registration atomically on server (works before email confirmation)
      const { error: regRpcErr } = await supabase.rpc('complete_registration', {
        p_user_id: uid,
        p_full_name: fullName.trim(),
        p_email: email.trim(),
        p_phone: phone.trim(),
        p_birth_date: birthDate,
        p_participant_type: participantType,
        p_gdpr_consent: gdprConsent,
        p_guardian_consent: guardianConsent,
        p_photo_consent: photoConsent,
        p_student_number: participantType === 'student' ? studentNumber.trim() : null,
        p_class_name: participantType === 'student' ? (className.trim() || null) : null,
        p_invitation_code: participantType === 'companion' ? invitationCode.trim().toUpperCase() : null,
        p_dietary_restrictions: participantType === 'companion' ? (dietaryRestrictions.trim() || null) : null,
      });

      if (regRpcErr) throw regRpcErr;

      setCompleted(true);
    } catch (err: any) {
      setError(err.message || 'Ocorreu um erro ao concluir a inscrição.');
    } finally {
      setLoading(false);
    }
  };

  if (completed) {
    return (
      <div className="min-h-screen bg-gala-gradient flex items-center justify-center px-4 pt-24 pb-12">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="gala-card rounded-2xl p-8 sm:p-12 max-w-lg w-full text-center"
        >
          <CheckCircle2 className="w-16 h-16 text-gold mx-auto mb-6" />
          <h1 className="font-serif text-4xl text-ivory mb-4">Inscrição Registada</h1>
          <p className="text-ivory/80 text-sm leading-relaxed mb-6">
            Enviámos um email de confirmação para <strong className="text-gold">{email}</strong>.
            A tua inscrição encontra-se agora com o estado <strong>"A aguardar validação"</strong> pela organização.
          </p>
          <Link
            to="/entrar"
            className="inline-block px-8 py-3.5 rounded-xl bg-gold text-navy-obsidian font-semibold text-xs uppercase tracking-[0.2em]"
          >
            Ir para Login
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gala-gradient pt-28 pb-16 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-10">
          <p className="text-xs uppercase tracking-[0.25em] text-gold mb-2">Etapa {step} de 4</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-ivory">Inscrição Individual</h1>
        </div>

        {/* Progress Bar */}
        <div className="grid grid-cols-4 gap-2 mb-8">
          {[1, 2, 3, 4].map((s) => (
            <div
              key={s}
              className={`h-1.5 rounded-full transition-colors ${s <= step ? 'bg-gold' : 'bg-navy-light'}`}
            />
          ))}
        </div>

        <div className="gala-card rounded-2xl p-6 sm:p-10">
          {error && (
            <div className="mb-6 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <h2 className="font-serif text-2xl text-ivory">Escolhe o tipo de participante</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setParticipantType('student')}
                  className={`p-6 rounded-xl border text-left transition-all ${
                    participantType === 'student'
                      ? 'border-gold bg-gold/10'
                      : 'border-gold/20 hover:border-gold/50'
                  }`}
                >
                  <GraduationCap className="w-8 h-8 text-gold mb-3" />
                  <h3 className="font-serif text-2xl text-ivory">Aluno (9.º Ano)</h3>
                  <p className="text-xs text-ivory/65 mt-1">Escola Secundária D. Afonso Sanches</p>
                </button>

                <button
                  type="button"
                  onClick={() => setParticipantType('companion')}
                  className={`p-6 rounded-xl border text-left transition-all ${
                    participantType === 'companion'
                      ? 'border-gold bg-gold/10'
                      : 'border-gold/20 hover:border-gold/50'
                  }`}
                >
                  <Users className="w-8 h-8 text-gold mb-3" />
                  <h3 className="font-serif text-2xl text-ivory">Acompanhante</h3>
                  <p className="text-xs text-ivory/65 mt-1">Requer código de convite de um aluno</p>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="w-full py-3.5 rounded-xl bg-gold text-navy-obsidian font-semibold text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-2"
              >
                Continuar <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="font-serif text-2xl text-ivory mb-4">Dados Pessoais</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs uppercase tracking-wider text-ivory/70 mb-1.5">Nome Completo *</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-navy-obsidian/80 border border-gold/25 text-ivory text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-ivory/70 mb-1.5">Data de Nascimento *</label>
                  <input
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-navy-obsidian/80 border border-gold/25 text-ivory text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-ivory/70 mb-1.5">Telemóvel *</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-navy-obsidian/80 border border-gold/25 text-ivory text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs uppercase tracking-wider text-ivory/70 mb-1.5">Email *</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-navy-obsidian/80 border border-gold/25 text-ivory text-sm"
                  />
                </div>

                {participantType === 'student' ? (
                  <>
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-ivory/70 mb-1.5">N.º de Estudante *</label>
                      <input
                        type="text"
                        value={studentNumber}
                        onChange={(e) => setStudentNumber(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-navy-obsidian/80 border border-gold/25 text-ivory text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-ivory/70 mb-1.5">Turma (ex: 9.º A)</label>
                      <input
                        type="text"
                        value={className}
                        onChange={(e) => setClassName(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-navy-obsidian/80 border border-gold/25 text-ivory text-sm"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-ivory/70 mb-1.5">Código de Convite *</label>
                      <input
                        type="text"
                        value={invitationCode}
                        onChange={(e) => setInvitationCode(e.target.value.toUpperCase())}
                        placeholder="EX: CONV-8F2A"
                        className="w-full px-4 py-3 rounded-xl bg-navy-obsidian/80 border border-gold/25 text-ivory text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-ivory/70 mb-1.5">Restrições Alimentares</label>
                      <input
                        type="text"
                        value={dietaryRestrictions}
                        onChange={(e) => setDietaryRestrictions(e.target.value)}
                        placeholder="Opcional"
                        className="w-full px-4 py-3 rounded-xl bg-navy-obsidian/80 border border-gold/25 text-ivory text-sm"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs uppercase tracking-wider text-ivory/70 mb-1.5">Palavra-passe *</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-navy-obsidian/80 border border-gold/25 text-ivory text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-ivory/70 mb-1.5">Confirmar Palavra-passe *</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-navy-obsidian/80 border border-gold/25 text-ivory text-sm"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-6 py-3.5 rounded-xl border border-gold/30 text-ivory text-xs uppercase tracking-wider flex items-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" /> Voltar
                </button>
                <button
                  type="button"
                  onClick={() => validateStep2() && setStep(3)}
                  className="flex-1 py-3.5 rounded-xl bg-gold text-navy-obsidian font-semibold text-xs uppercase tracking-[0.2em]"
                >
                  Continuar
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <h2 className="font-serif text-2xl text-ivory">Privacidade e Autorizações (RGPD)</h2>
              <label className="flex items-start gap-3 text-sm text-ivory/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={gdprConsent}
                  onChange={(e) => setGdprConsent(e.target.checked)}
                  className="mt-1 accent-gold"
                />
                <span>
                  Li e aceito a <Link to="/privacidade" className="text-gold underline">Política de Privacidade</Link> e os{' '}
                  <Link to="/termos" className="text-gold underline">Termos e Condições</Link>. *
                </span>
              </label>

              <label className="flex items-start gap-3 text-sm text-ivory/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={guardianConsent}
                  onChange={(e) => setGuardianConsent(e.target.checked)}
                  className="mt-1 accent-gold"
                />
                <span>
                  Declaro que o meu Encarregado de Educação autoriza a minha participação e o tratamento dos dados necessários para o Baile de Finalistas 2027. *
                </span>
              </label>

              <label className="flex items-start gap-3 text-sm text-ivory/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={photoConsent}
                  onChange={(e) => setPhotoConsent(e.target.checked)}
                  className="mt-1 accent-gold"
                />
                <span>
                  Autorizo a captação e disponibilização de fotografias do evento na galeria privada dos participantes.
                </span>
              </label>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-6 py-3.5 rounded-xl border border-gold/30 text-ivory text-xs uppercase tracking-wider"
                >
                  Voltar
                </button>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="flex-1 py-3.5 rounded-xl bg-gold text-navy-obsidian font-semibold text-xs uppercase tracking-[0.2em]"
                >
                  Rever Resumo
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <h2 className="font-serif text-2xl text-ivory">Resumo da Inscrição Individual</h2>
              <div className="p-5 rounded-xl bg-navy-obsidian/80 border border-gold/25 space-y-2 text-sm">
                <p><span className="text-ivory/60">Nome:</span> <strong className="text-ivory">{fullName}</strong></p>
                <p><span className="text-ivory/60">Categoria:</span> <strong className="text-gold">{participantType === 'student' ? 'Aluno (9.º ano)' : 'Acompanhante'}</strong></p>
                <p><span className="text-ivory/60">Email:</span> {email}</p>
                <p><span className="text-ivory/60">Preço Individual:</span> <strong className="text-gold">{individualPrice}</strong></p>
                <p className="text-xs text-ivory/50 pt-2">
                  Nota: Cada participante possui inscrição, pagamento e bilhete independentes.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="px-6 py-3.5 rounded-xl border border-gold/30 text-ivory text-xs uppercase tracking-wider"
                >
                  Voltar
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleCompleteRegistration}
                  className="flex-1 py-3.5 rounded-xl bg-gold text-navy-obsidian font-semibold text-xs uppercase tracking-[0.2em] disabled:opacity-50"
                >
                  {loading ? 'A registar...' : 'Confirmar Inscrição'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
