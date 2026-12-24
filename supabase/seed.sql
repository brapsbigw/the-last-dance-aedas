-- ============================================================================
-- SEED DATA FOR BAILE DE FINALISTAS 2027
-- ============================================================================

INSERT INTO public.event_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- Experiences ("O QUE TE ESPERA")
INSERT INTO public.event_content (section_key, title, description, icon_name, sort_order) VALUES
('experience', 'Fotógrafo profissional', 'Registo dos melhores momentos da noite, com fotografias individuais e de grupo.', 'Camera', 1),
('experience', 'DJ e música', 'Música durante toda a noite, com diferentes estilos e ambiente de festa.', 'Music', 2),
('experience', 'Pista de dança', 'Um espaço preparado para celebrar o fim desta etapa.', 'Sparkles', 3),
('experience', 'Jantar e catering', 'Uma experiência gastronómica preparada para os participantes.', 'Utensils', 4),
('experience', 'Decoração de gala', 'Um ambiente elegante, com iluminação e decoração temática.', 'Crown', 5),
('experience', 'Sessão fotográfica', 'Espaço dedicado a fotografias individuais, de amigos e de turma.', 'Aperture', 6),
('experience', 'Surpresas especiais', 'Momentos e atividades preparados especialmente para os finalistas.', 'Gift', 7),
('experience', 'Animação contínua', 'Momentos especiais preparados para celebrar o fim desta etapa até de madrugada.', 'Award', 8);

-- Program Timeline ("PROGRAMA DA NOITE")
INSERT INTO public.event_content (section_key, title, time_label, sort_order) VALUES
('program', 'Receção dos convidados', '18:30', 1),
('program', 'Bebida de boas-vindas (sem álcool)', 'Por anunciar', 2),
('program', 'Sessão fotográfica', 'Por anunciar', 3),
('program', 'Jantar', 'Por anunciar', 4),
('program', 'Discursos e agradecimentos', 'Por anunciar', 5),
('program', 'Abertura da pista de dança', 'Por anunciar', 6),
('program', 'Festa e animação', 'Até às 04:00', 7);

-- FAQs
INSERT INTO public.faqs (question, answer, sort_order) VALUES
('Quem pode participar?', 'Todos os alunos finalistas do 9.º ano da Escola Secundária D. Afonso Sanches, bem como os respetivos acompanhantes devidamente convidados e registados.', 1),
('Posso levar um acompanhante?', 'Sim, cada aluno pode gerar um código de convite único na sua área pessoal para o seu acompanhante, sujeito ao limite definido pela organização.', 2),
('Como faço a inscrição?', 'Basta clicar em "Inscrever-me", escolher o tipo de conta (Aluno ou Acompanhante), preencher os dados e aguardar a validação da organização.', 3),
('Como funciona o pagamento?', 'Os pagamentos são individuais por participante e podem ser efetuados por MB WAY, transferência bancária ou presencialmente após validação da inscrição.', 4),
('Quanto custa a inscrição?', 'O valor da inscrição para alunos é de 60 €.', 5),
('Qual é o preço dos acompanhantes?', 'O preço dos acompanhantes é independente do preço dos alunos e encontra-se atualmente "Preço a anunciar" até definição final pela administração.', 6),
('Como recebo o meu bilhete?', 'Assim que a inscrição for aprovada e o pagamento confirmado, o bilhete digital com QR Code fica disponível na tua área pessoal para consulta e download em PDF.', 7),
('Qual é o dress code?', 'O dress code oficial será anunciado brevemente pela comissão de finalistas.', 8),
('A que horas começa o baile?', 'O horário detalhado será anunciado brevemente. A data oficial é 9 de junho de 2027.', 9),
('Como posso consultar as fotografias?', 'Após o evento, as fotografias serão disponibilizadas na galeria oficial da plataforma, respeitando as autorizações de privacidade.', 10),
('Posso cancelar a inscrição?', 'Sim, contactando a organização através dos canais oficiais antes do prazo limite.', 11),
('Existe limite de participantes?', 'Sim, a lotação está sujeita à capacidade do espaço (Aquário — Vila do Conde).', 12);
