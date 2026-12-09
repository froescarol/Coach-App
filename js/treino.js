export class RegistroCarga {
  constructor(pesoKg, repeticoesOuArray, data = new Date().toISOString()) {
    this.pesoKg = Number(pesoKg);

    if (Array.isArray(repeticoesOuArray)) {
      this.repeticoesPorSerie = repeticoesOuArray
        .map((r) => Number(r))
        .filter((r) => Number.isFinite(r) && r > 0);
      const soma = this.repeticoesPorSerie.reduce((acc, r) => acc + r, 0);
      this.repeticoes = this.repeticoesPorSerie.length
        ? Number((soma / this.repeticoesPorSerie.length).toFixed(1))
        : 0;
    } else {
      this.repeticoes = Number(repeticoesOuArray) || 0;
      this.repeticoesPorSerie = this.repeticoes > 0 ? [this.repeticoes] : [];
    }

    this.data = data;
  }
}

export class Exercicio {
  constructor({ id, divisao, nome, seriesAlvo = 2, registros = [] }) {
    this.id = id;
    this.divisao = divisao;
    this.nome = nome;
    this.seriesAlvo = seriesAlvo;
    this.registros = registros.map(
      (r) => new RegistroCarga(r.pesoKg, r.repeticoesPorSerie ?? r.repeticoes, r.data)
    );
  }

  ultimoRegistro() {
    return this.registros.length ? this.registros[this.registros.length - 1] : null;
  }

  avaliarTendencia(anterior, atual) {
    if (!anterior) return "inicial";
    if (atual.pesoKg > anterior.pesoKg) return "progressao";
    if (atual.pesoKg < anterior.pesoKg) return "regressao";
    if (atual.repeticoes > anterior.repeticoes) return "progressao";
    if (atual.repeticoes < anterior.repeticoes) return "regressao";
    return "manutencao";
  }

  registrarCarga(pesoKg, repeticoes, data = new Date().toISOString()) {
    const anterior = this.ultimoRegistro();
    const atual = new RegistroCarga(pesoKg, repeticoes, data);
    this.registros.push(atual);
    return {
      exercicioId: this.id,
      divisao: this.divisao,
      nome: this.nome,
      status: this.avaliarTendencia(anterior, atual),
      anterior,
      atual,
      data
    };
  }
}

export class FichaTreino {
  constructor(dataFicha) {
    this.id = dataFicha.id;
    this.nome = dataFicha.nome;
    this.dataInicio = dataFicha.dataInicio;
    this.duracaoDias = dataFicha.duracaoDias || 120;
    this.mapaDiasSemana = dataFicha.mapaDiasSemana || {};
    this.ordemFila = dataFicha.ordemFila || ["Inferior 1", "Superior 1", "Inferior 2", "Superior 2"];
    this.ultimoTreinoConcluido = dataFicha.ultimoTreinoConcluido || null;
    this.exercicios = (dataFicha.exercicios || []).map((e) => new Exercicio(e));
  }

  detectarTreinoDoDia(dataRef = new Date()) {
    const diaSemana = dataRef.getDay();
    const porDiaSemana = this.mapaDiasSemana[diaSemana] || null;

    let proximoFila = this.ordemFila[0];
    if (this.ultimoTreinoConcluido) {
      const idx = this.ordemFila.indexOf(this.ultimoTreinoConcluido);
      proximoFila = this.ordemFila[(idx + 1) % this.ordemFila.length];
    }

    return {
      divisaoRecomendada: porDiaSemana || proximoFila,
      porDiaSemana,
      proximoFila,
      ehDiaProgramado: Boolean(porDiaSemana)
    };
  }

  exerciciosPorDivisao(divisao) {
    return this.exercicios.filter((ex) => ex.divisao === divisao);
  }

  diasDecorridos(dataRef = new Date()) {
    const inicio = new Date(`${this.dataInicio}T00:00:00`);
    const diffMs = dataRef - inicio;
    return Math.floor(diffMs / (1000 * 60 * 60 * 24));
  }

  diasRestantesCiclo(dataRef = new Date()) {
    return this.duracaoDias - this.diasDecorridos(dataRef);
  }

  precisaTrocarFicha(dataRef = new Date()) {
    return this.diasRestantesCiclo(dataRef) <= 0;
  }

  resumoCargasParaNovaFicha() {
    return this.exercicios.map((ex) => {
      const ult = ex.ultimoRegistro();
      return {
        divisao: ex.divisao,
        nome: ex.nome,
        ultimaCargaKg: ult ? ult.pesoKg : null,
        ultimasReps: ult ? ult.repeticoes : null
      };
    });
  }

  renovarCiclo(dataRef = new Date()) {
    this.dataInicio = dataRef.toISOString().slice(0, 10);
    this.exercicios.forEach((ex) => {
      ex.registros = [];
    });
    this.ultimoTreinoConcluido = null;
  }

  toJSON() {
    return {
      id: this.id,
      nome: this.nome,
      dataInicio: this.dataInicio,
      duracaoDias: this.duracaoDias,
      mapaDiasSemana: this.mapaDiasSemana,
      ordemFila: this.ordemFila,
      ultimoTreinoConcluido: this.ultimoTreinoConcluido,
      exercicios: this.exercicios
    };
  }
}

export class RelatorioMensal {
  constructor(sessoesTreino = []) {
    this.sessoesTreino = sessoesTreino;
  }

  gerar(anoMes) {
    const sessoesDoMes = this.sessoesTreino.filter((s) => s.data.startsWith(anoMes));
    const porExercicio = new Map();

    for (const sessao of sessoesDoMes) {
      for (const item of sessao.itens || []) {
        if (!porExercicio.has(item.nome)) {
          porExercicio.set(item.nome, {
            nome: item.nome,
            divisao: item.divisao,
            progressao: 0,
            manutencao: 0,
            regressao: 0,
            cargaInicial: item.atual?.pesoKg ?? null,
            cargaFinal: item.atual?.pesoKg ?? null
          });
        }
        const entry = porExercicio.get(item.nome);
        if (item.status === "progressao") entry.progressao += 1;
        if (item.status === "manutencao") entry.manutencao += 1;
        if (item.status === "regressao") entry.regressao += 1;
        if (item.atual?.pesoKg != null) entry.cargaFinal = item.atual.pesoKg;
      }
    }

    return {
      anoMes,
      totalSessoes: sessoesDoMes.length,
      exercicios: Array.from(porExercicio.values())
    };
  }
}