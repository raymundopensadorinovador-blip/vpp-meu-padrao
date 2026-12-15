# MAP / TIM-01 — protocolo técnico inicial

## Escopo
Instrumento exploratório v1.0, separado do teste VPP existente. Não é diagnóstico, não indica causa traumática, não fornece prescrição terapêutica nem comprova internalização inconsciente. As 16 afirmações são apresentadas na ordem original; A–E são aceitação declarada; X é item omitido, nunca convertido em pontuação.

## Fluxo
- /map/tim-01: demonstração com dados fictícios, sem persistência de respostas nem gabarito na interface.
- Atalhos em /painel e /clinico/painel.
- NEXT_PUBLIC_TIM01_ENABLED ausente ou diferente de true: demonstração apenas.
- Após revisão ética, privacidade, termo completo e autorização: aplicar schema revisado, cadastrar participantes adultos autorizados (active=true) por operação administrativa e habilitar a variável. A variável não é uma barreira de segurança; o RLS e os grants controlam a escrita.
- Respostas enviadas são imutáveis para o participante, com versão, consentimento e data do servidor. Retirada/exclusão mediante procedimento formal da equipe, antes de abertura do piloto.
- Não misturar respostas de pesquisa com prontuários clínicos ou conceder acesso automático a todos os terapeutas.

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
- Validar RLS com duas contas de teste, incluindo tentativa de acesso cruzado e escrita sem inscrição.
- Implementar área restrita do pesquisador, chave de pontuação e protocolo de observação.
- Executar npm run build e teste mobile, de navegação, item omitido, revisão, envio duplicado e falha de conexão.
- Manter o piloto desabilitado até revisão e aprovação.
