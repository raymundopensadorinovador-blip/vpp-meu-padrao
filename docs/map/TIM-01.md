# MAP / TIM-01 — protocolo técnico inicial

## Escopo
Instrumento exploratório v1.0, separado do teste VPP existente. Não é diagnóstico, não indica causa traumática, não fornece prescrição terapêutica nem comprova internalização inconsciente. As 16 afirmações são apresentadas na ordem original; A–E são aceitação declarada; X é item omitido, nunca convertido em pontuação.

## Fluxo
- /map/tim-01: demonstração com dados fictícios, sem persistência de respostas nem gabarito na interface.
- Atalhos em /painel e /clinico/painel.
- NEXT_PUBLIC_TIM01_ENABLED ausente ou diferente de true: demonstração apenas.
- Após revisão ética, privacidade, termo completo e autorização: aplicar schema revisado, cadastrar participantes adultos autorizados (active=true) por operação administrativa e habilitar a variável. A variável não é uma barreira de segurança; o RLS e os grants controlam a escrita.
- Respostas enviadas são imutáveis para o participante, com versão, consentimento e data do servidor. A autorização de consulta clínica é opcional e revogável pelo histórico; aplica-se aos vínculos ativos atuais ou futuros enquanto vigente. Retirada/exclusão mediante procedimento formal da equipe, antes de abertura do piloto.
- Não misturar respostas de pesquisa com prontuários clínicos ou conceder acesso automático a todos os terapeutas. A ficha do paciente contém link para consulta das respostas compartilhadas; o histórico é separado. O RLS proposto depende de confirmar que get_linked_patients_for_therapist() devolve somente vínculos ativos do usuário autenticado.

## Próxima etapa: área restrita do pesquisador
O repositório é público: não publicar gabarito, regras de previsão reservadas nem dados de participantes nele. Armazenar regras em estrutura privada com autorização no servidor, versionamento e registro de alterações. Definir equipe de pesquisa e escopo de acesso; não confiar em um papel informado pelo navegador. O painel clínico existente não constitui autorização de pesquisa.

1. Calcular contrastes por dimensão com regra previamente registrada. Item X: dimensão incompleta, sem imputação na v1.0.
2. Registrar previsão, versão da regra, data e identificador pseudonimizado antes da observação.
3. Coletar observações independentes do cotidiano (24 h, 7 dias e até 30 dias), sem indução de trauma. Definir critérios de compatibilidade antes do estudo.
4. Classificar resultados compatíveis, incompatíveis e inconclusivos; comparar com baseline, reportar tamanho de amostra e perdas. Nunca tratar concordância como validação do MAP.
5. Separar os dados identificáveis e a análise; minimizar coleta e definir política de retenção, exclusão, acesso e trilha de auditoria.

## Bloqueios de ativação
- Confirmar projeto Supabase e esquema existente; executar SQL somente em ambiente autorizado.
- Revisar consentimento completo, segurança, governança e requisitos éticos aplicáveis; não cadastrar voluntários antes disso.
- Validar RLS com contas fictícias de paciente, terapeuta vinculado e não vinculado; confirmar negativa sem consentimento, após revogação ou encerramento do vínculo, escrita sem inscrição e impossibilidade de editar respostas. Conferir assinatura e implementação do RPC existente antes de aplicar o SQL.
- Implementar área restrita do pesquisador, chave de pontuação e protocolo de observação.
- Executar npm run build e teste mobile, de navegação, item omitido, revisão, envio duplicado e falha de conexão.
- Manter o piloto desabilitado até revisão e aprovação.

## Motor de análise v1.0 implementado
- Resumo neutro das seis opções ao concluir a demonstração ou envio; sem resultado diagnóstico para o participante.
- Migração `map_tim01_versioned_scoring_predictions`: cálculo automático por tentativa no banco; regra privada, versão fixa, quatro contrastes e hipóteses registradas no momento da submissão. Omissões tornam a dimensão incompleta; não são zeros. Contraste de 25 pontos é exploratório.
- A área clínica consulta as previsões somente para tentativas compartilhadas por paciente com vínculo ativo. O exemplo fictício aparece quando a coleta está desligada. Não divulgar previsões durante a observação independente.
- Testes SQL em transações revertidas: leitura pelo próprio participante, acesso do terapeuta vinculado, bloqueio de usuário não vinculado, bloqueio de previsão pelo participante, revogação e encerramento do vínculo; reativação direta negada. Sem persistência de dados fictícios.
- Auditoria prospectiva com resultados observados e comparação com baseline permanece pendente. Manter a coleta real desligada até revisão ética e de consentimento e validação ponta a ponta.

## Auditoria prospectiva v1.0
- Migração aplicada: map_tim01_prospective_observation_audit_v1. Tabela de observações imutáveis por tentativa e visão security_invoker que cruza observações posteriores com previsões versionadas já armazenadas.
- Observação autorrelatada, sem texto livre. O participante escolhe contexto, data/hora e resposta; prazo de ocorrência de 30 dias a partir do teste, tolerância de registro de um dia. O banco rejeita datas anteriores ao teste, futuras e fora do prazo, além de duplicatas por tentativa/domínio/data.
- Comparação por domínio: respostas A/B confrontadas com direção previamente registrada. Respostas mistas, ausência de oportunidade ou previsão sem direção são inconclusivas. O paciente não recebe a previsão nem o resultado da auditoria; terapeuta não pode registrar em nome do paciente. Acesso clínico exige vínculo e compartilhamento vigente.
- Testes transacionais fictícios: três classificações diferentes, leitura do paciente sem acesso à auditoria, leitura por terapeuta vinculado, bloqueio de registro pelo terapeuta, de registro anterior ao teste, de leitura pelo não vinculado e de leitura após revogação. Todos os dados de teste revertidos. Sem coleta real habilitada.
- Limitações: autorrelatos não são avaliações independentes, observações repetidas não são amostras independentes, seleção de episódios pode introduzir viés; nenhuma porcentagem de validação científica. Planejar amostragem periódica, avaliação independente, comparador de referência e protocolo ético antes de pesquisa com participantes reais.

## Mapa funcional individual V1.0
- Migração aplicada: map_functional_reflection_fields_v1. Novos campos opcionais de critério relatado e consequência percebida, sem modificar respostas e previsões anteriores. O autorrelato não é evidência de filtro inconsciente.
- A ficha clínica mostra o mapa por tentativa e quatro dimensões: contexto, distribuição A/B/mista/sem oportunidade, critérios declarados, hipótese de filtragem e proteção, consequências percebidas, foco de investigação e evidências datadas.
- Recorrência descritiva: >=3 respostas direcionais em >=3 datas UTC distintas, com >=75% de uma resposta entre A/B; caso contrário, insuficiente ou variável. Regra arbitrária de visualização, não validada. Hipótese específica de preservação somente se a previsão anterior indicar preservação e os relatos apresentarem recorrência A; ainda exige investigação e explicações alternativas. Não atribuir um mecanismo se os dados são insuficientes. Não produzir perfil, origem traumática ou RFV automática.
- Dados carregados com RLS e paginação; demonstração fictícia isolada. O paciente recebe apenas perguntas opcionais e seus relatos, não hipóteses. SQL de teste com transação revertida: aceitação de campos opcionais, rejeição de categoria inválida, leitura vinculada e bloqueio de leitura não vinculada/revogada; sem registros persistidos.
- A coleta com participantes reais continua desabilitada. Validação clínica, comparação independente e análise longitudinal entre tentativas ainda pendentes.

## Rastreamento retrospectivo V1.0
- Migração aplicada: map_retrospective_hypotheses_v1. Registros reservados ao terapeuta autor com vínculo ativo e compartilhamento vigente da tentativa. Sem edição ou exclusão pelo cliente; revisões adicionam nova versão e preservam a anterior. Referência da revisão deve pertencer à mesma tentativa, dimensão, etapa e autor; apenas uma revisão direta por registro.
- Seis etapas: padrão atual, ativação, manutenção, referência possível, experiências formadoras possíveis e possibilidade de mudança. Linha do tempo organiza períodos referidos aproximados, não estabelece ordem causal.
- Cada entrada separa natureza da informação, declaração, sustentação, explicações alternativas/contradições e grau de sustentação. Não há estado de causalidade confirmada; referência, formação ou mudança parcialmente sustentada exige justificativa.
- Não recuperar memórias, induzir relatos nem identificar o instante exato de trauma ou PRF automaticamente. Não expor previsões durante coleta prospectiva. Minimizar informações pessoais; demonstração só com dados fictícios.
- Teste SQL transacional revertido: criação e revisão pelo autor vinculado, rejeição de revisão cruzada, rejeição de hipótese parcialmente sustentada sem justificativa, bloqueio do paciente, não vinculado e acesso revogado. Privilégios de edição e leitura anônima negados; nenhuma entrada fictícia permaneceu.
- Coleta real ainda desabilitada. Futuro PRF e acompanhamento RFV requerem protocolo e validação próprios.

## PRF — Registro de candidatos V1.0
- Migração aplicada: map_prf_candidate_registry_v1. Cadastro clínico reservado ao terapeuta autor, vinculado e autorizado; sem edição ou exclusão direta pelo cliente. Revisões preservam versões anteriores.
- Exige fonte do rastreamento na mesma tentativa, autor e dimensão, de padrão atual, ativação, manutenção ou possibilidade de mudança. Fontes contrariadas ou substituídas não podem fundamentar novos candidatos; a interface sinaliza fonte antiga para reavaliação. A retirada de candidato é uma revisão, não exclusão.
- Campos obrigatórios: manutenção possível, candidato, justificativa, alternativas/refutação, indicador observável, referência inicial (pode ser não medida), mudança esperada, limites de segurança e prazo de revisão proposto (7/14/30/60/90 dias). Estados: proposto, em investigação, retirado. Nenhum estado confirma causalidade ou eficácia.
- Testes SQL transacionais revertidos: inserção, revisão, rejeição de fonte de outra dimensão e fonte substituída, bloqueio de leitura por paciente, não vinculado e após revogação; privilégios de edição/exclusão/leitura anônima negados. Nenhum dado de teste persistido.
- PRF é hipótese de trabalho. Não prescreve intervenção, não identifica trauma nem substitui profissional qualificado. Concordância do paciente e plano RFV devem ser avaliados separadamente. Coleta real permanece desabilitada; demonstração isolada no navegador.

## Planejamento da RFV V1.0
- Migração aplicada: map_rfv_planning_and_patient_decision_v1. Plano compartilhável com campos de objetivo, referência inicial, indicador, resultado esperado, acompanhamento profissional, limites de segurança e prazo sugerido de revisão. Autor clínico precisa de vínculo ativo, compartilhamento e PRF próprio vigente em investigação. Propostas somente após a janela prospectiva de 30 dias e o dia adicional de registro, para não misturar as etapas de pesquisa. Isso não impede cuidado clínico habitual.
- Paciente pode concordar, recusar ou retirar concordância; cada versão tem decisão independente. Concordância não ativa tratamento e não substitui consentimento clínico ou ético. Revogação bloqueia nova concordância e leitura clínica; paciente conserva acesso a suas propostas e pode retirar concordância anterior. Pausa e encerramento são versões, não exclusões. PRF e hipóteses privadas continuam inacessíveis ao paciente; os campos do plano são compartilhados e não devem conter notas privadas.
- Testes transacionais revertidos: proposta pelo terapeuta vinculado, decisão pelo paciente, bloqueio de decisão pelo profissional, acesso do paciente ao plano sem acesso ao PRF, nova versão sem herdar concordância, bloqueio a usuário não vinculado, retirada após revogação e bloqueio de nova concordância após revogação. Privilégios de alteração/exclusão/leitura anônima negados. Sem dados de teste persistidos.
- Demonstrações nas duas áreas são independentes e não enviam dados. Coleta real permanece desabilitada. Medidas longitudinais, avaliação de sustentabilidade e ativação clínica não implementadas.

## Acompanhamento longitudinal da RFV V1.0
- Migrações aplicadas: map_rfv_longitudinal_followup_v1 e map_rfv_followup_active_enrollment_guard. Início explícito pelo terapeuta autor após concordância do paciente com a versão vigente, inscrição ativa, PRF e fonte retrospectiva vigentes, vínculo e compartilhamento. Sem início automático.
- Autorrelatos por versão: autonomia e desconforto opcionais de 0 a 10 (exploratórios, não validados), mudança percebida, abrangência de contextos, registro textual do indicador acordado e pedido de pausa. Datas de registro no servidor; valores ausentes não são zero. Marcos sugeridos de 7/14/30/60/90 dias mais prazo do plano; sem notificações automáticas.
- Gráfico temporal e histórico separados por versão; revisão profissional reservada com evidências, alternativas e próximo passo, categorias provisórias sem classificação automática ou comprovação causal. Após pausa, retirada, revisão, revogação ou fonte desatualizada, bloquear novos autorrelatos; revisão profissional histórica pode ser registrada pelo autor enquanto vínculo e compartilhamento permanecerem vigentes. Paciente preserva acesso aos próprios registros. A revisão não é atendimento de emergência.
- Teste SQL transacional revertido: início sem concordância e pelo paciente bloqueados; início pelo autor autorizado, registro pelo paciente, bloqueio de registro pelo terapeuta, leitura vinculada, revisão privada, pausa, nova versão sem herdar concordância, retirada, bloqueio de não vinculado e acesso após revogação. Zero de dados de teste persistidos. Regra de inscrição ativa adicional verificada no catálogo; não executado teste funcional específico dessa regra adicional.
- Demonstrações independentes, sem envio. A coleta real permanece desabilitada. Validação científica, gestão ética, medidas validadas e testes ponta a ponta com contas de teste são necessários antes de habilitar participantes reais.

## Central de Pesquisa V1.0
- Migração map_research_central_private_consent_and_dataset_v1 aplicada; tabelas privadas de configuração, pesquisadores, consentimentos e revisões. Desabilitada, sem pesquisadores ou participantes inscritos. Nenhum papel clínico concede pesquisa. RPCs checam identidade, papel, ativação e permissão de exportação; sem acesso direto às tabelas privadas.
- 12 hipóteses, formulações de trabalho, métodos, resultados contrários e limitações, revisão histórica. Painel de cobertura, comparação MAP vs sempre A/B nos mesmos episódios, média por pessoa, análise individual, PRF e RFV por versão. Exportação CSV sem identificadores originais/textos clínicos/datas exatas. Pseudonimização não é anonimização. Limite 20.000 linhas explícito.
- Participação: consulta do próprio status e retirada independentemente do vínculo clínico. Consentimento específico verificado documentalmente antes de inscrição administrativa; nenhuma autorização real cadastrada. Não há termo ético aprovado ou fluxo de recrutamento ativo. Demonstrações fictícias independentes.
- Testes SQL em transação revertida: configuração desativada, usuário não autorizado, escopo de consentimento e exclusão de dados anteriores, pseudonimização de IDs, comparação compatível/incompatível, bloqueio de exportação sem permissão, exportação autorizada sem notas, revisão de hipótese e retirada. Zero registros de teste persistidos. Testes RFV reais ponta a ponta e avaliação estatística permanecem pendentes.
- Rascunho metodológico em docs/map/RESEARCH-PROTOCOL-DRAFT.md. Não pré-registrado ou validado.
