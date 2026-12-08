const STORAGE_KEY = "treino_dieta_peso_state_v1";

export class StorageManager {
  constructor(storageKey = STORAGE_KEY) {
    this.storageKey = storageKey;
  }

  carregarEstadoPadrao() {
    const hoje = new Date().toISOString().slice(0, 10);
    return {
      fichaAtiva: {
        id: "ficha-1",
        nome: "Ficha 4x - Inferior / Superior",
        dataInicio: hoje,
        duracaoDias: 120,
        mapaDiasSemana: {
          1: "Inferior 1",
          3: "Superior 1",
          5: "Inferior 2",
          6: "Superior 2"
        },
        ordemFila: ["Inferior 1", "Superior 1", "Inferior 2", "Superior 2"],
        ultimoTreinoConcluido: null,
        exercicios: [
          { id: "ex-1", divisao: "Inferior 1", nome: "Agachamento Hack", seriesAlvo: 2, registros: [] },
          { id: "ex-2", divisao: "Inferior 1", nome: "Cadeira Extensora", seriesAlvo: 2, registros: [] },
          { id: "ex-3", divisao: "Inferior 1", nome: "Mesa ou Cadeira Flexora", seriesAlvo: 2, registros: [] },
          { id: "ex-4", divisao: "Superior 1", nome: "Puxada Alta", seriesAlvo: 2, registros: [] },
          { id: "ex-5", divisao: "Superior 1", nome: "Remada Baixa", seriesAlvo: 2, registros: [] },
          { id: "ex-6", divisao: "Superior 1", nome: "Elevação Lateral", seriesAlvo: 2, registros: [] },
          { id: "ex-7", divisao: "Inferior 2", nome: "Stiff / RDL", seriesAlvo: 2, registros: [] },
          { id: "ex-8", divisao: "Inferior 2", nome: "Leg Press", seriesAlvo: 2, registros: [] },
          { id: "ex-9", divisao: "Inferior 2", nome: "Elevação Pélvica", seriesAlvo: 2, registros: [] },
          { id: "ex-10", divisao: "Superior 2", nome: "Desenvolvimento", seriesAlvo: 2, registros: [] },
          { id: "ex-11", divisao: "Superior 2", nome: "Rosca Direta / Cabo", seriesAlvo: 2, registros: [] },
          { id: "ex-12", divisao: "Superior 2", nome: "Tríceps Pulley", seriesAlvo: 2, registros: [] }
        ]
      },
      sessoesTreino: [],
      alimentosCustom: [],
      consumosDieta: [],
      registrosPeso: []
    };
  }

  carregarEstado() {
    const raw = localStorage.getItem(this.storageKey);
    if (!raw) {
      const inicial = this.carregarEstadoPadrao();
      this.salvarEstado(inicial);
      return inicial;
    }
    try {
      return JSON.parse(raw);
    } catch {
      const inicial = this.carregarEstadoPadrao();
      this.salvarEstado(inicial);
      return inicial;
    }
  }

  salvarEstado(estado) {
    localStorage.setItem(this.storageKey, JSON.stringify(estado));
  }

  async carregarAlimentosBase() {
    try {
      const res = await fetch("./data/alimentos.json");
      if (!res.ok) return [];
      return await res.json();
    } catch {
      return [];
    }
  }

  exportarBackupJSON() {
    const estado = this.carregarEstado();
    const blob = new Blob([JSON.stringify(estado, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `backup-treino-dieta-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
}