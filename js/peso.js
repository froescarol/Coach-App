export class RegistroPeso {
  constructor(pesoKg, dataISO, observacao = "") {
    this.pesoKg = Number(pesoKg);
    this.data = dataISO;
    this.observacao = observacao;
  }
}

export class PainelSemanal {
  constructor(registrosPeso = [], sessoesTreino = [], diarioAlimentar = null) {
    this.registrosPeso = registrosPeso
      .map((r) => new RegistroPeso(r.pesoKg, r.data, r.observacao))
      .sort((a, b) => a.data.localeCompare(b.data));
    this.sessoesTreino = sessoesTreino;
    this.diarioAlimentar = diarioAlimentar;
  }

  adicionarPeso(pesoKg, dataISO, observacao = "") {
    const idx = this.registrosPeso.findIndex((r) => r.data === dataISO);
    const novo = new RegistroPeso(pesoKg, dataISO, observacao);
    if (idx >= 0) {
      this.registrosPeso[idx] = novo;
    } else {
      this.registrosPeso.push(novo);
    }
    this.registrosPeso.sort((a, b) => a.data.localeCompare(b.data));
    return this.registrosPeso;
  }

  gerarCruzamento() {
    return this.registrosPeso.map((reg, index) => {
      const anterior = index > 0 ? this.registrosPeso[index - 1] : null;
      const deltaKg = anterior ? Number((reg.pesoKg - anterior.pesoKg).toFixed(2)) : null;

      const dataFim = new Date(`${reg.data}T23:59:59`);
      const dataInicio = new Date(dataFim);
      dataInicio.setDate(dataFim.getDate() - 6);

      const sessoesSemana = this.sessoesTreino.filter((s) => {
        const d = new Date(`${s.data.slice(0, 10)}T12:00:00`);
        return d >= dataInicio && d <= dataFim;
      });

      let progressao = 0;
      let manutencao = 0;
      let regressao = 0;
      for (const s of sessoesSemana) {
        for (const item of s.itens || []) {
          if (item.status === "progressao") progressao += 1;
          if (item.status === "manutencao") manutencao += 1;
          if (item.status === "regressao") regressao += 1;
        }
      }

      let mediaKcal = 0;
      if (this.diarioAlimentar) {
        const consumosSemana = this.diarioAlimentar.consumos.filter((c) => {
          const d = new Date(`${c.data}T12:00:00`);
          return d >= dataInicio && d <= dataFim;
        });
        const diasComRegistro = [...new Set(consumosSemana.map((c) => c.data))];
        mediaKcal = this.diarioAlimentar.mediaCaloriasPorData(diasComRegistro);
      }

      return {
        data: reg.data,
        pesoKg: reg.pesoKg,
        deltaKg,
        observacao: reg.observacao,
        sessoesCount: sessoesSemana.length,
        progressao,
        manutencao,
        regressao,
        mediaKcal
      };
    });
  }
}