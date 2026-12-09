import { StorageManager } from "./storage.js";
import { FichaTreino, RelatorioMensal } from "./treino.js";
import { DiarioAlimentar, LeitorTabelaNutricional } from "./dieta.js";
import { PainelSemanal } from "./peso.js";
import { UIRenderer } from "./ui.js";

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

class AppController {
  constructor() {
    this.storage = new StorageManager();
    this.state = this.storage.carregarEstado();
    this.ficha = new FichaTreino(this.state.fichaAtiva);
    this.diario = null;
    this.leitorOCR = new LeitorTabelaNutricional();
    this.ui = new UIRenderer();
    this.divisaoAtual = this.ficha.detectarTreinoDoDia().divisaoRecomendada;
    this.alimentoSelecionado = null;
  }

  async init() {
    const baseAlimentos = await this.storage.carregarAlimentosBase();
    this.diario = new DiarioAlimentar(
      [...(this.state.alimentosCustom || []), ...baseAlimentos],
      this.state.consumosDieta || []
    );

    const inputDataPeso = document.getElementById("input-peso-data");
    if (inputDataPeso && !inputDataPeso.value) {
      inputDataPeso.value = new Date().toISOString().slice(0, 10);
    }

    this.bindEventos();
    this.atualizarTudo();
  }

  salvarTudo() {
    this.state.fichaAtiva = this.ficha.toJSON();
    this.state.consumosDieta = this.diario.consumos;
    this.state.alimentosCustom = this.diario.catalogo.filter((a) => String(a.id).startsWith("custom-"));
    this.storage.salvarEstado(this.state);
  }

  atualizarTudo() {
    const painel = new PainelSemanal(this.state.registrosPeso, this.state.sessoesTreino, this.diario);
    const relatorio = new RelatorioMensal(this.state.sessoesTreino).gerar(new Date().toISOString().slice(0, 7));

    this.ui.renderAlertaCiclo(this.ficha, () => {
      alert("Resumo das últimas cargas salvo no relatório. Iniciando novo ciclo de 120 dias.");
      this.ficha.renovarCiclo();
      this.divisaoAtual = this.ficha.detectarTreinoDoDia().divisaoRecomendada;
      this.salvarTudo();
      this.atualizarTudo();
    });

    this.ui.renderTreinoDoDia(this.ficha, this.divisaoAtual, (novaDiv) => {
      this.divisaoAtual = novaDiv;
      this.ui.renderTreinoDoDia(this.ficha, this.divisaoAtual, (d) => {
        this.divisaoAtual = d;
        this.atualizarTudo();
      });
    });

    this.ui.renderDieta(this.diario);
    this.ui.renderResultadosBusca(this.diario.buscar(""), (al) => this.selecionarAlimento(al));
    this.ui.renderPesoECruzamento(painel.gerarCruzamento());
    this.ui.renderRelatorios(this.ficha, relatorio);
  }

  selecionarAlimento(alimento) {
    this.alimentoSelecionado = alimento;
    const box = document.getElementById("form-consumo");
    const nomeEl = document.getElementById("alimento-selecionado-nome");
    const pesoInput = document.getElementById("peso-consumido");
    const previaEl = document.getElementById("previa-macros");

    box.classList.remove("hidden");
    nomeEl.textContent = `${alimento.nome} ${alimento.marca ? `(${alimento.marca})` : ""}`;

    const atualizarPrevia = () => {
      const m = alimento.calcularParaPeso(pesoInput.value);
      previaEl.textContent = `${m.kcal} kcal • Carbo: ${m.carbo}g • Prot: ${m.proteina}g • Gord: ${m.gordura}g`;
    };

    pesoInput.oninput = atualizarPrevia;
    atualizarPrevia();
  }

  bindEventos() {
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(btn.dataset.tab)?.classList.add("active");
      });
    });

    document.getElementById("btn-exportar")?.addEventListener("click", () => {
      this.storage.exportarBackupJSON();
    });

    document.getElementById("btn-finalizar-treino")?.addEventListener("click", () => {
      const cards = document.querySelectorAll(".ex-item");
      const itensSessao = [];

      cards.forEach((card) => {
        const exId = card.dataset.exId;
        const peso = Number(card.querySelector(".input-peso")?.value);
        const r1 = Number(card.querySelector(".input-reps-1")?.value);
        const r2 = Number(card.querySelector(".input-reps-2")?.value);

        const repsArray = [r1, r2].filter((r) => Number.isFinite(r) && r > 0);
        const exercicio = this.ficha.exercicios.find((e) => e.id === exId);

        if (exercicio && peso > 0 && repsArray.length > 0) {
          itensSessao.push(exercicio.registrarCarga(peso, repsArray));
        }
      });

      if (!itensSessao.length) {
        alert("Preencha carga e repetições de pelo menos um exercício.");
        return;
      }

      this.state.sessoesTreino.push({
        id: `sessao-${Date.now()}`,
        divisao: this.divisaoAtual,
        data: new Date().toISOString(),
        itens: itensSessao
      });
      this.ficha.ultimoTreinoConcluido = this.divisaoAtual;
      this.salvarTudo();
      this.atualizarTudo();
      alert("Treino finalizado e progressões calculadas!");
    });

    document.getElementById("busca-alimento")?.addEventListener("input", (e) => {
      const lista = this.diario.buscar(e.target.value);
      this.ui.renderResultadosBusca(lista, (al) => this.selecionarAlimento(al));
    });

    document.getElementById("btn-add-consumo")?.addEventListener("click", () => {
      if (!this.alimentoSelecionado) return;
      const gramas = Number(document.getElementById("peso-consumido").value);
      if (gramas <= 0) return;
      this.diario.registrarConsumo(this.alimentoSelecionado, gramas);
      this.salvarTudo();
      this.ui.renderDieta(this.diario);
    });

    document.getElementById("btn-abrir-cadastro-manual")?.addEventListener("click", () => {
      document.getElementById("form-alimento-custom").classList.remove("hidden");
    });

    document.getElementById("btn-cancelar-custom")?.addEventListener("click", () => {
      document.getElementById("form-alimento-custom").classList.add("hidden");
    });

    document.getElementById("btn-salvar-alimento-custom")?.addEventListener("click", () => {
      const nome = document.getElementById("custom-nome").value.trim();
      if (!nome) return;
      const novo = this.diario.adicionarAlimentoAoCatalogo({
        nome,
        marca: document.getElementById("custom-marca").value.trim(),
        porcaoBaseGramas: Number(document.getElementById("custom-porcao").value) || 100,
        kcalBase: Number(document.getElementById("custom-kcal").value) || 0,
        carboBase: Number(document.getElementById("custom-carbo").value) || 0,
        proteinaBase: Number(document.getElementById("custom-prot").value) || 0,
        gorduraBase: Number(document.getElementById("custom-gord").value) || 0
      });
      this.selecionarAlimento(novo);
      document.getElementById("form-alimento-custom").classList.add("hidden");
      this.salvarTudo();
      this.atualizarTudo();
    });

    document.getElementById("input-foto-tabela")?.addEventListener("change", async (e) => {
      const arquivo = e.target.files?.[0];
      if (!arquivo) return;
      document.getElementById("form-alimento-custom").classList.remove("hidden");
      document.getElementById("custom-nome").value = arquivo.name.replace(/\.[^.]+$/, "");
      try {
        const dados = await this.leitorOCR.lerImagem(arquivo);
        document.getElementById("custom-porcao").value = dados.porcaoBaseGramas;
        document.getElementById("custom-kcal").value = dados.kcalBase;
        document.getElementById("custom-carbo").value = dados.carboBase;
        document.getElementById("custom-prot").value = dados.proteinaBase;
        document.getElementById("custom-gord").value = dados.gorduraBase;
      } catch (err) {
        alert("Não foi possível ler a foto automaticamente. Preencha os campos manualmente.");
      }
    });

    document.getElementById("btn-salvar-peso")?.addEventListener("click", () => {
      const peso = Number(document.getElementById("input-peso-kg").value);
      const data = document.getElementById("input-peso-data").value;
      const obs = document.getElementById("input-peso-obs").value.trim();
      if (!peso || !data) return;

      const painel = new PainelSemanal(this.state.registrosPeso, this.state.sessoesTreino, this.diario);
      this.state.registrosPeso = painel.adicionarPeso(peso, data, obs);
      this.salvarTudo();
      this.atualizarTudo();
    });
  }
}

const app = new AppController();
app.init();