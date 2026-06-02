import Link from "next/link";

export default function TermosPage() {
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
            Termos de Uso
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-[#5F564C]">
            Estes termos apresentam as condições gerais de uso da plataforma
            VPP — Meu Padrão. Ao utilizar o aplicativo, o usuário declara que leu,
            compreendeu e concorda com as condições abaixo.
          </p>

          <div className="mt-8 space-y-7 text-sm leading-relaxed text-[#3F372F]">
            <section>
              <h2 className="mb-2 text-lg font-semibold text-[#2F2A24]">
                1. Finalidade da plataforma
              </h2>
              <p>
                O VPP — Meu Padrão é uma plataforma digital criada para apoiar a
                reflexão pessoal, a organização de informações subjetivas e o
                acompanhamento de padrões emocionais e comportamentais.
              </p>
              <p className="mt-3">
                A plataforma pode ser utilizada por pacientes, terapeutas,
                psicanalistas, profissionais da área do cuidado, estudantes e
                instituições parceiras, conforme os recursos disponíveis em cada
                tipo de acesso.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-[#2F2A24]">
                2. Limites de uso e ausência de diagnóstico
              </h2>
              <p>
                O VPP não realiza diagnóstico psicológico, psiquiátrico, médico
                ou psicanalítico. A plataforma não substitui atendimento
                profissional, avaliação clínica, acompanhamento terapêutico,
                supervisão ou orientação médica.
              </p>
              <p className="mt-3">
                Os resultados, registros, comparativos, alertas e documentos
                gerados devem ser compreendidos como recursos de apoio à
                observação, à reflexão e à conversa clínica.
              </p>
              <p className="mt-3">
                A interpretação das informações deve ser feita com
                responsabilidade, considerando o contexto do usuário e, quando
                houver acompanhamento, a análise do profissional responsável.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-[#2F2A24]">
                3. Responsabilidade do usuário
              </h2>
              <p>
                O usuário é responsável pelas informações que registra no
                aplicativo, incluindo respostas, relatos, registros emocionais,
                sonhos, situações vividas, anamnese e demais conteúdos inseridos
                voluntariamente.
              </p>
              <p className="mt-3">
                O usuário deve utilizar a plataforma de forma ética,
                respeitosa, verdadeira e compatível com sua finalidade de apoio
                reflexivo, terapêutico, formativo ou organizacional.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-[#2F2A24]">
                4. Responsabilidade do profissional vinculado
              </h2>
              <p>
                Quando houver vínculo entre paciente e terapeuta, o profissional
                vinculado é responsável pela interpretação, condução clínica,
                sigilo profissional e uso adequado das informações acessadas
                dentro da plataforma.
              </p>
              <p className="mt-3">
                O VPP não define condutas terapêuticas, não substitui supervisão
                profissional e não assume a responsabilidade técnica pelo
                acompanhamento realizado fora da plataforma.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-[#2F2A24]">
                5. Compartilhamento com terapeuta
              </h2>
              <p>
                Quando o paciente estiver vinculado a um terapeuta, as
                informações registradas no aplicativo poderão ser acessadas pelo
                profissional vinculado, com a finalidade de apoiar o
                acompanhamento terapêutico, a preparação de sessões, a leitura de
                padrões e a organização do histórico clínico.
              </p>
              <p className="mt-3">
                O paciente poderá solicitar o encerramento do vínculo, conforme
                os recursos disponíveis na plataforma.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-[#2F2A24]">
                6. Uso proibido
              </h2>
              <p>
                É proibido utilizar o VPP para prometer cura, emitir diagnósticos
                automáticos, substituir atendimento de emergência, expor dados de
                terceiros sem autorização, violar sigilo profissional ou utilizar
                informações pessoais de forma abusiva.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-[#2F2A24]">
                7. Situações de crise ou emergência
              </h2>
              <p>
                Em caso de sofrimento intenso, crise emocional, risco de
                autoagressão, pensamento suicida, violência ou emergência, o
                usuário deve procurar ajuda profissional imediata, serviço de
                saúde, atendimento de emergência ou uma pessoa de confiança.
              </p>
              <p className="mt-3">
                O VPP não é um serviço de emergência e não substitui atendimento
                presencial ou especializado em situações de risco.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-[#2F2A24]">
                8. Alterações nos termos
              </h2>
              <p>
                Estes termos poderão ser atualizados para refletir melhorias da
                plataforma, mudanças legais ou ajustes necessários ao uso do
                serviço. A versão atualizada ficará disponível nesta página.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-lg font-semibold text-[#2F2A24]">
                9. Contato
              </h2>
              <p>
                Dúvidas, solicitações ou pedidos relacionados ao uso da
                plataforma podem ser enviados pelos canais oficiais informados
                pelo VPP — Meu Padrão.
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