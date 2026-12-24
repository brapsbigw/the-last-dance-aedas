import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { Download, CheckCircle2, Clock } from 'lucide-react';
import { Ticket } from '@/types/database';

interface DigitalTicketCardProps {
  ticket: Ticket;
  fullName: string;
}

export const DigitalTicketCard: React.FC<DigitalTicketCardProps> = ({ ticket, fullName }) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    QRCode.toDataURL(ticket.qr_token, {
      width: 260,
      margin: 2,
      color: {
        dark: '#071B35',
        light: '#F5F3EF',
      },
    }).then(setQrDataUrl);
  }, [ticket.qr_token]);

  const handleDownloadPdf = () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5' });
    doc.setFillColor(7, 27, 53);
    doc.rect(0, 0, 148, 210, 'F');

    doc.setDrawColor(200, 164, 93);
    doc.setLineWidth(0.8);
    doc.rect(8, 8, 132, 194);

    doc.setTextColor(200, 164, 93);
    doc.setFontSize(10);
    doc.text('ESCOLA SECUNDÁRIA D. AFONSO SANCHES', 74, 24, { align: 'center' });

    doc.setTextColor(245, 243, 239);
    doc.setFontSize(22);
    doc.text('BAILE DE FINALISTAS 2027', 74, 36, { align: 'center' });

    doc.setFontSize(11);
    doc.setTextColor(200, 164, 93);
    doc.text('9 DE JUNHO DE 2027 · AQUÁRIO, VILA DO CONDE', 74, 46, { align: 'center' });

    doc.setTextColor(245, 243, 239);
    doc.setFontSize(15);
    doc.text(fullName.toUpperCase(), 74, 68, { align: 'center' });

    doc.setFontSize(10);
    doc.setTextColor(200, 164, 93);
    doc.text(
      ticket.participant_type === 'student' ? 'ALUNO FINALISTA (9.º ANO)' : 'ACOMPANHANTE',
      74,
      76,
      { align: 'center' }
    );

    if (qrDataUrl) {
      doc.addImage(qrDataUrl, 'PNG', 44, 90, 60, 60);
    }

    doc.setFontSize(11);
    doc.setTextColor(245, 243, 239);
    doc.text(`BILHETE: ${ticket.ticket_code}`, 74, 165, { align: 'center' });

    doc.setFontSize(8);
    doc.setTextColor(200, 164, 93);
    doc.text('Bilhete pessoal e intransmissível. Válido para uma única entrada.', 74, 185, { align: 'center' });

    doc.save(`Bilhete-${ticket.ticket_code}.pdf`);
  };

  return (
    <div className="gala-card rounded-2xl p-6 sm:p-8 border-gold/40 relative overflow-hidden">
      <div className="flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="space-y-3 text-center md:text-left">
          <span className="text-[11px] uppercase tracking-[0.25em] text-gold">Convite Oficial de Gala</span>
          <h3 className="font-serif text-3xl text-ivory">{fullName}</h3>
          <p className="text-xs uppercase tracking-widest text-gold">
            {ticket.participant_type === 'student' ? 'Aluno Finalista · 9.º Ano' : 'Acompanhante'}
          </p>
          <div className="pt-2 text-sm text-ivory/75 space-y-1">
            <p>Baile de Finalistas 2027 · D. Afonso Sanches</p>
            <p>9 de junho de 2027 · Aquário, Vila do Conde</p>
            <p className="font-mono text-xs text-gold pt-1">ID: {ticket.ticket_code}</p>
          </div>
          <div className="pt-3 flex items-center justify-center md:justify-start gap-3">
            {ticket.is_used ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-amber-300 bg-amber-500/10 px-3 py-1.5 rounded-full border border-amber-500/30">
                <Clock className="w-3.5 h-3.5" /> Utilizado
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/30">
                <CheckCircle2 className="w-3.5 h-3.5" /> Válido para Entrada
              </span>
            )}
            <button
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gold text-navy-obsidian text-xs font-semibold uppercase tracking-wider hover:bg-gold-light transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Guardar PDF
            </button>
          </div>
        </div>

        <div className="bg-ivory p-3 rounded-xl shadow-xl shrink-0">
          {qrDataUrl && <img src={qrDataUrl} alt="QR Code do Bilhete" className="w-40 h-40" />}
        </div>
      </div>
    </div>
  );
};
