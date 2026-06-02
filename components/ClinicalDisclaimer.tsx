type ClinicalDisclaimerProps = {
    variant?: "short" | "full";
    className?: string;
  };
  
  export default function ClinicalDisclaimer({
    variant = "short",
    className = "",
  }: ClinicalDisclaimerProps) {
    if (variant === "full") {
      return (
        <section
          className={`rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 ${className}`}
        >
          <h2 className="mb-2 text-base font-semibold text-amber-950">
            Aviso importante
          </h2>
  
          <p className="leading-relaxed">
            O VPP — Meu Padrão é uma ferramenta digital de apoio à reflexão,
            organização de informações subjetivas e acompanhamento de padrões
            emocionais e comportamentais.
          </p>
  
          <p className="mt-3 leading-relaxed">
            As informações apresentadas no aplicativo não constituem diagnóstico
            psicológico, psiquiátrico, médico ou psicanalítico. O VPP não substitui
            atendimento profissional, avaliação clínica, supervisão, acompanhamento
            terapêutico ou orientação médica.
          </p>
  
          <p className="mt-3 leading-relaxed">
            Os resultados, registros, comparativos e alertas devem ser
            compreendidos como recursos de apoio à observação e à conversa clínica,
            sempre dependendo da análise responsável de um profissional qualificado
            quando houver acompanhamento.
          </p>
  
          <p className="mt-3 leading-relaxed">
            Em situações de sofrimento intenso, risco emocional, pensamento de
            autoagressão, crise ou emergência, o usuário deve procurar ajuda
            profissional imediata, serviço de saúde, pessoa de confiança ou
            atendimento de emergência.
          </p>
        </section>
      );
    }
  
    return (
      <section
        className={`rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 ${className}`}
      >
        <p className="leading-relaxed">
          <strong>Aviso:</strong> o VPP — Meu Padrão não realiza diagnóstico e não
          substitui atendimento profissional. As informações servem como apoio à
          reflexão, à organização clínica e à conversa terapêutica.
        </p>
      </section>
    );
  }