import Link from "next/link";

export default function PrivacidadePage() {
  return (
    <main className="min-h-screen bg-[#F8F4EC] px-4 py-8 text-[#2F2A24]">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6">
          <Link
            href="/"
            className="text-sm font-medium text-[#7A5A3A] hover:underline"
          >
            ← Voltar
          </Link>
        </div>

        <section className="rounded-3xl bg-white p-6 shadow-sm md:p-8">
          <p className="mb-2 text-sm font-medium uppercase tracking-wide text-[#8A6A48]">
            VPP — Meu Padrão
          </p>

          <h1 className="text-2xl font-semibold md:text-3xl">
            Política de Privacidade
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-[#5F564C]">
            Esta política explica como o VPP — Meu Padrão coleta, utiliza,
            armazena e protege informações pessoais dos usuários da plataforma.
          </p>

          <div className="mt-8 space-y-7 text-sm leading-relaxed text-[#3F372F]">
            <section>
              <h2 className="mb-2 text-lg font-semibold text-[#2F2A24]">
                1. Quem somos
              </h2>
              <p>
                O VPP — Meu Padrão é uma plataforma digital de apoio à reflexão,
                organização de informações subjetivas e acompanhamento de
                padrões emocionais e comportamentais.
              </p>
              <p className="mt-3">
                A plataforma pode ser utilizada por pacientes, terapeutas,
                psicanalistas, estudantes e instituições parceiras, conforme os
                recursos disponíveis em cada tipo de acesso.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-[#2F2A24]">
                2. Quais dados podemos coletar
              </h2>
              <p>
                Podemos coletar dados informados diretamente pelo usuário, como
                nome, e-mail, tipo de conta, respostas ao teste VPP, anamnese,
                registros emocionais, relatos de sonhos, situações vividas,
                observações pessoais, encaminhamentos e demais informações
                inseridas voluntariamente na plataforma.
              </p>
              <p className="mt-3">
                Também podemos coletar dados técnicos necessários ao
                funcionamento da conta, autenticação, segurança, notificações e
                manutenção da plataforma.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-[#2F2A24]">
                3. Dados sensíveis
              </h2>
              <p>
                Algumas informações registradas no VPP podem revelar aspectos
                emocionais, subjetivos, terapêuticos ou relacionados à saúde do
                usuário. Esses dados devem ser tratados com cuidado reforçado e
                utilizados apenas para as finalidades descritas nesta política.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-[#2F2A24]">
                4. Para que usamos os dados
              </h2>
              <p>
                Os dados são utilizados para criar e manter a conta do usuário,
                permitir o funcionamento dos recursos da plataforma, gerar
                resultados, organizar registros, preservar histórico, permitir
                vínculo entre paciente e terapeuta, preparar sessões, emitir
                documentos, enviar notificações e melhorar a segurança do
                sistema.
              </p>
              <p className="mt-3">
                As informações também podem ser usadas para suporte técnico,
                correção de erros e melhoria da experiência de uso, sempre
                respeitando a finalidade da plataforma.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-[#2F2A24]">
                5. Quem pode acessar os dados
              </h2>
              <p>
                O próprio usuário pode acessar suas informações dentro da
                plataforma, conforme os recursos disponíveis em sua conta.
              </p>
              <p className="mt-3">
                Quando houver vínculo entre paciente e terapeuta, o profissional
                vinculado poderá acessar informações disponibilizadas pelo
                paciente com a finalidade de apoiar o acompanhamento terapêutico
                e a organização clínica.
              </p>
              <p className="mt-3">
                A equipe técnica responsável pela plataforma poderá acessar
                informações apenas quando necessário para suporte, segurança,
                manutenção, prevenção de falhas ou cumprimento de obrigação
                legal.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-[#2F2A24]">
                6. Compartilhamento de dados
              </h2>
              <p>
                O VPP não tem como finalidade vender dados pessoais dos usuários.
              </p>
              <p className="mt-3">
                O compartilhamento poderá ocorrer com terapeuta vinculado,
                serviços técnicos necessários ao funcionamento da plataforma,
                autoridades competentes quando houver obrigação legal ou mediante
                autorização do usuário.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-[#2F2A24]">
                7. Armazenamento e segurança
              </h2>
              <p>
                As informações são armazenadas em ambiente digital com medidas
                técnicas de segurança, autenticação e controle de acesso.
              </p>
              <p className="mt-3">
                Embora sejam adotadas medidas razoáveis de proteção, nenhum
                sistema digital é totalmente livre de riscos. Por isso, a
                plataforma deve ser utilizada com responsabilidade, e o usuário
                deve proteger seus dados de acesso.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-[#2F2A24]">
                8. Direitos do usuário
              </h2>
              <p>
                O usuário poderá solicitar informações sobre seus dados,
                correção, atualização, exclusão, revogação de consentimento ou
                encerramento de vínculo, conforme as regras da plataforma e a
                legislação aplicável.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-[#2F2A24]">
                9. Encerramento de conta ou vínculo
              </h2>
              <p>
                O usuário poderá solicitar o encerramento de sua conta ou de
                vínculos com profissionais, conforme os recursos disponíveis na
                plataforma.
              </p>
              <p className="mt-3">
                Algumas informações poderão ser mantidas quando necessário para
                cumprimento de obrigação legal, segurança, registro de uso,
                prevenção de fraude ou exercício regular de direitos.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-[#2F2A24]">
                10. Alterações nesta política
              </h2>
              <p>
                Esta Política de Privacidade poderá ser atualizada para refletir
                mudanças na plataforma, melhorias de segurança, ajustes legais ou
                novas funcionalidades. A versão atualizada ficará disponível
                nesta página.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-[#2F2A24]">
                11. Contato
              </h2>
              <p>
                Dúvidas, solicitações ou pedidos relacionados à privacidade e ao
                tratamento de dados podem ser enviados pelos canais oficiais
                informados pelo VPP — Meu Padrão.
              </p>
            </section>
          </div>

          <div className="mt-8 rounded-2xl bg-[#F8F4EC] p-4 text-xs leading-relaxed text-[#5F564C]">
            <p>
              Última atualização: junho de 2026.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}