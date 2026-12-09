export class UIRenderer {
  constructor() {
    this.el = {
      headerTitle: document.getElementById("header-title"),
      headerSubtitle: document.getElementById("header-subtitle"),
      alertaFicha: document.getElementById("alerta-ficha"),
      treinoSugestao: document.getElementById("treino-sugestao"),
      listaExercicios: document.getElementById("lista-exercicios"),
      resumoMacrosDia: document.getElementById("resumo-macros-dia"),
      resultadosBusca: document.getElementById("resultados-busca"),
      listaConsumoHoje: document.getElementById("lista-consumo-hoje"),
      graficoPeso: document.getElementById("grafico-peso"),
      cruzamentoSemanal: document.getElementById("cruzamento-semanal"),
      infoCicloFicha: document.getElementById("info-ciclo-ficha"),
      relatorioMensalBox: document.getElementById("relatorio-mensal-box")
    };
  }

  renderAlertaCiclo(ficha, onRenovar) {
    const restantes = ficha.diasRestantesCiclo();
    if (restantes <= 0) {
      this.el.alertaFicha.classList.remove("hidden");
      this.el.alertaFicha.innerHTML = `
        <strong>Ciclo de 4 meses concluído!</strong> Hora de revisar/trocar a ficha de treino.
        <button id="btn-renovar-ficha" class="btn-secondary" type="button">Iniciar Nova Ficha</button>
      `;
      document.getElementById("btn-renovar-ficha")?.addEventListener("click", onRenovar);
    } else {
      this.el.alertaFicha.classList.add("hidden");
      this.el.alertaFicha.innerHTML = "";
    }
  }

  renderTreinoDoDia(ficha, divisaoSelecionada, onTrocarDivisao) {
    const deteccao = ficha.detectarTreinoDoDia();
    const ativa = divisaoSelecionada || deteccao.divisaoRecomendada;
    const exercicios = ficha.exerciciosPorDivisao(ativa);

    this.el.headerSubtitle.textContent = `Automático hoje: ${deteccao.divisaoRecomendada} • Exibindo: ${ativa}`;

    this.el.treinoSugestao.innerHTML = `
      <div class="row-inline">
        <strong>Treino do Dia: ${ativa}</strong>
      </div>
      <div class="row-actions mt-sm">
        ${ficha.ordemFila
          .map(
            (div) =>
              `<button class="${div === ativa ? "btn-primary" : "btn-outline"} btn-divisao" data-divisao="${div}" type="button">${div}</button>`
          )
          .join("")}
      </div>
    `;

    this.el.treinoSugestao.querySelectorAll(".btn-divisao").forEach((btn) => {
      btn.addEventListener("click", () => onTrocarDivisao(btn.dataset.divisao));
    });

    this.el.listaExercicios.innerHTML = exercicios
      .map((ex) => {
        const ult = ex.ultimoRegistro();
        const reps1 = ult?.repeticoesPorSerie?.[0] ?? ult?.repeticoes ?? "";
        const reps2 = ult?.repeticoesPorSerie?.[1] ?? ult?.repeticoesPorSerie?.[0] ?? "";

        const refTexto = ult
          ? ult.repeticoesPorSerie?.length
            ? `Último: ${ult.pesoKg} kg • Reps: ${ult.repeticoesPorSerie.join(" / ")}`
            : `Último: ${ult.pesoKg} kg × ${ult.repeticoes} reps`
          : ex.cargaRef
          ? `Ref.: ${ex.cargaRef}${ex.repsRef ? ` (${ex.repsRef})` : ""}`
          : "Sem registro anterior";

        const seletorAgacho = ex.ehPadraoAgacho
          ? `
            <select class="select-agacho mt-sm" style="width:100%;padding:9px;border-radius:8px;background:#0f172a;color:#f8fafc;border:1px solid #334155;">
              <option value="">Escolha o padrão de agacho do dia...</option>
              ${(ficha.padroesAgacho || [])
                .map((p) => `<option value="${p.nome}">${p.nome} — ${p.referencia}</option>`)
                .join("")}
            </select>
          `
          : "";

        return `
          <div class="card ex-item" data-ex-id="${ex.id}">
            <strong>${ex.nome}</strong> <span class="muted">(${ex.seriesAlvo} séries)</span>
            <p class="muted">${refTexto}</p>
            ${seletorAgacho}
            <div class="row-inline mt-sm">
              <input type="number" class="input-peso" step="0.5" placeholder="Carga (kg)" value="${ult ? ult.pesoKg : ""}" />
              <input type="number" class="input-reps-1" min="1" placeholder="Reps S1" value="${reps1}" />
              <input type="number" class="input-reps-2" min="1" placeholder="Reps S2" value="${reps2}" />
            </div>
            <p class="status-preview muted mt-sm"></p>
          </div>
        `;
      })
      .join("");
  }

  renderDieta(diario, dataISO = new Date().toISOString().slice(0, 10)) {
    const resumo = diario.resumoDia(dataISO);
    this.el.resumoMacrosDia.innerHTML = `
      <h2>Resumo do Dia (${dataISO})</h2>
      <p><strong>${resumo.kcal} kcal</strong> • Carbo: ${resumo.carbo}g • Prot: ${resumo.proteina}g • Gord: ${resumo.gordura}g</p>
    `;

    this.el.listaConsumoHoje.innerHTML = resumo.itens.length
      ? resumo.itens
          .map(
            (item) => `<li>${item.nome} (${item.gramas}g) — <strong>${item.kcal} kcal</strong> (P: ${item.proteina}g | C: ${item.carbo}g | G: ${item.gordura}g)</li>`
          )
          .join("")
      : `<li class="muted">Nenhum alimento registrado hoje.</li>`;
  }

  renderResultadosBusca(alimentos, onSelecionar) {
    this.el.resultadosBusca.innerHTML = alimentos
      .slice(0, 6)
      .map(
        (al) => `
          <button class="btn-outline full-width mt-sm item-busca" data-id="${al.id}" type="button">
            ${al.nome} ${al.marca ? `(${al.marca})` : ""} — ${al.kcalBase} kcal / ${al.porcaoBaseGramas}g
          </button>
        `
      )
      .join("");

    this.el.resultadosBusca.querySelectorAll(".item-busca").forEach((btn) => {
      btn.addEventListener("click", () => {
        const encontrado = alimentos.find((a) => a.id === btn.dataset.id);
        if (encontrado) onSelecionar(encontrado);
      });
    });
  }

  renderPesoECruzamento(cruzamento) {
    if (!cruzamento.length) {
      this.el.graficoPeso.innerHTML = `<p class="muted">Registre seu peso de sexta-feira para gerar o gráfico.</p>`;
      this.el.cruzamentoSemanal.innerHTML = `<p class="muted">Sem semanas registradas ainda.</p>`;
      return;
    }

    const maxPeso = Math.max(...cruzamento.map((c) => c.pesoKg));
    const minPeso = Math.min(...cruzamento.map((c) => c.pesoKg));
    const faixa = Math.max(maxPeso - minPeso, 1);

    this.el.graficoPeso.innerHTML = cruzamento
      .map((item) => {
        const largura = Math.max(15, Math.round(((item.pesoKg - minPeso) / faixa) * 85) + 15);
        const deltaTxt =
          item.deltaKg === null
            ? ""
            : item.deltaKg > 0
            ? `<span class="badge-up">+${item.deltaKg} kg</span>`
            : item.deltaKg < 0
            ? `<span class="badge-down">${item.deltaKg} kg</span>`
            : `<span class="badge-same">0 kg</span>`;
        return `
          <div class="mt-sm">
            <div class="row-inline"><span>${item.data}</span> <strong>${item.pesoKg} kg</strong> ${deltaTxt}</div>
            <div style="height:10px;background:#22c55e;width:${largura}%;border-radius:6px;margin-top:4px;"></div>
          </div>
        `;
      })
      .join("");

    this.el.cruzamentoSemanal.innerHTML = [...cruzamento]
      .reverse()
      .map(
        (c) => `
          <div class="card mt-sm">
            <strong>Semana encerrada em ${c.data}</strong>
            <p class="muted">Peso: <strong>${c.pesoKg} kg</strong> (${c.deltaKg ?? "—"} kg) • Média Dieta: <strong>${c.mediaKcal} kcal/dia</strong></p>
            <p class="muted">Treinos: ${c.sessoesCount} sessões • <span class="badge-up">↑ ${c.progressao}</span> <span class="badge-same">= ${c.manutencao}</span> <span class="badge-down">↓ ${c.regressao}</span></p>
          </div>
        `
      )
      .join("");
  }

  renderRelatorios(ficha, relatorioMensal) {
    const restantes = ficha.diasRestantesCiclo();
    const resumoCargas = ficha.resumoCargasParaNovaFicha()
      .map((r) => `<li>${r.divisao} — <strong>${r.nome}</strong>: ${r.ultimaCargaKg != null ? `${r.ultimaCargaKg} kg × ${r.ultimasReps} reps` : "sem registro"}</li>`)
      .join("");

    this.el.infoCicloFicha.innerHTML = `
      <h2>Ciclo da Ficha (4 Meses / ${ficha.duracaoDias} Dias)</h2>
      <p>Início: <strong>${ficha.dataInicio}</strong> • Dias restantes: <strong>${Math.max(0, restantes)} dias</strong></p>
      <h3>Resumo de Cargas para Próxima Troca</h3>
      <ul class="clean-list">${resumoCargas}</ul>
    `;

    const linhas = relatorioMensal.exercicios.length
      ? relatorioMensal.exercicios
          .map(
            (ex) => `
              <li>
                <strong>${ex.nome}</strong> (${ex.divisao}) — Carga final: ${ex.cargaFinal ?? "—"} kg |
                <span class="badge-up">↑ ${ex.progressao}</span>
                <span class="badge-same">= ${ex.manutencao}</span>
                <span class="badge-down">↓ ${ex.regressao}</span>
              </li>
            `
          )
          .join("")
      : `<li class="muted">Nenhum treino registrado em ${relatorioMensal.anoMes}.</li>`;

    this.el.relatorioMensalBox.innerHTML = `
      <h2>Relatório Mensal (${relatorioMensal.anoMes})</h2>
      <p class="muted">Sessões concluídas no mês: <strong>${relatorioMensal.totalSessoes}</strong></p>
      <ul class="clean-list">${linhas}</ul>
    `;
  }
}