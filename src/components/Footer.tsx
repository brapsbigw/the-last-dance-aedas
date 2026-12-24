import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-navy-obsidian border-t border-gold/15 pt-16 pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-12 border-b border-gold/10">
          <div>
            <h3 className="font-serif text-2xl text-gold mb-3">Baile de Finalistas 2027</h3>
            <p className="text-sm text-ivory/70 leading-relaxed">
              9.º Ano da Escola Secundária D. Afonso Sanches.<br />
              9 de junho de 2027 · Aquário, Vila do Conde.
            </p>
          </div>

          <div>
            <h4 className="text-xs uppercase tracking-[0.2em] text-gold mb-4">Navegação</h4>
            <ul className="space-y-2 text-sm text-ivory/75">
              <li><a href="/#nossa-noite" className="hover:text-gold transition-colors">A Nossa Noite</a></li>
              <li><a href="/#programa" className="hover:text-gold transition-colors">Programa</a></li>
              <li><a href="/#precos" className="hover:text-gold transition-colors">Preços e Inscrições</a></li>
              <li><Link to="/galeria" className="hover:text-gold transition-colors">Galeria</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs uppercase tracking-[0.2em] text-gold mb-4">Privacidade e Legal</h4>
            <ul className="space-y-2 text-sm text-ivory/75">
              <li><Link to="/privacidade" className="hover:text-gold transition-colors">Política de Privacidade (RGPD)</Link></li>
              <li><Link to="/termos" className="hover:text-gold transition-colors">Termos e Condições</Link></li>
              <li><Link to="/entrar" className="hover:text-gold transition-colors">Área Pessoal</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ivory/50">
          <p>© 2027 Comissão de Finalistas — Escola Secundária D. Afonso Sanches.</p>
          <p>Desenvolvido com rigor, elegância e proteção de dados.</p>
        </div>
      </div>
    </footer>
  );
};
