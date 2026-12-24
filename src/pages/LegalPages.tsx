import React from 'react';

export const PrivacyPolicyPage: React.FC = () => (
  <div className="min-h-screen bg-gala-gradient pt-28 pb-16 px-4">
    <div className="max-w-3xl mx-auto gala-card rounded-2xl p-8 sm:p-10 space-y-5 text-sm text-ivory/80 leading-relaxed">
      <h1 className="font-serif text-4xl text-ivory">Política de Privacidade (RGPD)</h1>
      <p>
        Os dados recolhidos nesta plataforma destinam-se exclusivamente à organização, validação de inscrições, gestão de pagamentos individuais, emissão de bilhetes digitais e controlo de entradas do Baile de Finalistas 2027 da Escola Secundária D. Afonso Sanches.
      </p>
      <p>
        Tratando-se de um evento com participação de alunos menores de idade, é obrigatória a autorização do respetivo Encarregado de Educação. Nenhum dado pessoal (data de nascimento, email, contacto ou restrições alimentares) é tornado público.
      </p>
      <p>
        Os dados são protegidos por políticas de Row Level Security (RLS) e encriptação em trânsito e em repouso.
      </p>
    </div>
  </div>
);

export const TermsPage: React.FC = () => (
  <div className="min-h-screen bg-gala-gradient pt-28 pb-16 px-4">
    <div className="max-w-3xl mx-auto gala-card rounded-2xl p-8 sm:p-10 space-y-5 text-sm text-ivory/80 leading-relaxed">
      <h1 className="font-serif text-4xl text-ivory">Termos e Condições</h1>
      <p>
        A inscrição no Baile de Finalistas 2027 é individual e intransmissível. Cada aluno e cada acompanhante possui uma conta, inscrição, pagamento e bilhete digital próprios.
      </p>
      <p>
        O bilhete digital com QR Code é válido para uma única entrada e só é emitido após aprovação da inscrição e confirmação do pagamento pela organização.
      </p>
    </div>
  </div>
);
