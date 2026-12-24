import React, { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { CheckCircle2, XCircle, AlertTriangle, QrCode } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface ScanResult {
  status: 'GREEN' | 'RED' | 'ORANGE';
  message: string;
  participant_name?: string;
  participant_type?: string;
  payment_status?: string;
  ticket_code?: string;
}

export const CheckInScannerPage: React.FC = () => {
  const [manualCode, setManualCode] = useState('');
  const [result, setResult] = useState<ScanResult | null>(null);
  const [loading, setLoading] = useState(false);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  const validateToken = async (token: string) => {
    if (!token.trim() || loading) return;
    setLoading(true);
    const { data, error } = await supabase.rpc('validate_and_checkin_ticket', {
      p_qr_token: token.trim(),
    });
    setLoading(false);

    if (error || !data) {
      setResult({ status: 'RED', message: 'Erro ao comunicar com o servidor.' });
      return;
    }
    setResult(data as ScanResult);
  };

  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      'qr-reader',
      { fps: 10, qrbox: { width: 250, height: 250 } },
      false
    );
    scanner.render(
      (decodedText) => {
        validateToken(decodedText);
      },
      () => {}
    );
    scannerRef.current = scanner;

    return () => {
      scanner.clear().catch(() => {});
    };
  }, []);

  const statusStyles = {
    GREEN: 'bg-emerald-500/20 border-emerald-400 text-emerald-200',
    RED: 'bg-red-500/20 border-red-400 text-red-200',
    ORANGE: 'bg-amber-500/20 border-amber-400 text-amber-200',
  };

  return (
    <div className="min-h-screen bg-gala-gradient pt-24 pb-16 px-4">
      <div className="max-w-lg mx-auto space-y-6">
        <div className="text-center">
          <p className="text-xs uppercase tracking-[0.25em] text-gold mb-1">Equipa de Entradas</p>
          <h1 className="font-serif text-3xl sm:text-4xl text-ivory">Validação QR</h1>
        </div>

        <div className="gala-card rounded-2xl p-4 overflow-hidden">
          <div id="qr-reader" className="w-full rounded-xl overflow-hidden" />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            validateToken(manualCode);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="Ou inserir código (ex: BF27-...)"
            className="flex-1 px-4 py-3 rounded-xl bg-navy-obsidian/80 border border-gold/25 text-ivory text-sm font-mono"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-3 rounded-xl bg-gold text-navy-obsidian font-semibold text-xs uppercase tracking-wider"
          >
            Validar
          </button>
        </form>

        {result && (
          <div className={`p-6 rounded-2xl border-2 text-center space-y-2 ${statusStyles[result.status]}`}>
            {result.status === 'GREEN' && <CheckCircle2 className="w-12 h-12 mx-auto" />}
            {result.status === 'RED' && <XCircle className="w-12 h-12 mx-auto" />}
            {result.status === 'ORANGE' && <AlertTriangle className="w-12 h-12 mx-auto" />}

            <h2 className="font-serif text-2xl font-semibold">{result.message}</h2>
            {result.participant_name && (
              <p className="text-base font-medium">{result.participant_name}</p>
            )}
            {result.participant_type && (
              <p className="text-xs uppercase tracking-widest opacity-80">
                {result.participant_type === 'student' ? 'Aluno Finalista' : 'Acompanhante'}
              </p>
            )}
            {result.ticket_code && (
              <p className="font-mono text-xs opacity-75 pt-1">Bilhete: {result.ticket_code}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
