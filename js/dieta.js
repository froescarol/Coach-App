export class Alimento {
  constructor({
    id,
    nome,
    marca = "",
    porcaoBaseGramas = 100,
    kcalBase = 0,
    carboBase = 0,
    proteinaBase = 0,
    gorduraBase = 0
  }) {
    this.id = id;
    this.nome = nome;
    this.marca = marca;
    this.porcaoBaseGramas = Number(porcaoBaseGramas) || 100;
    this.kcalBase = Number(kcalBase) || 0;
    this.carboBase = Number(carboBase) || 0;
    this.proteinaBase = Number(proteinaBase) || 0;
    this.gorduraBase = Number(gorduraBase) || 0;
  }

  calcularParaPeso(gramas) {
    const fator = (Number(gramas) || 0) / this.porcaoBaseGramas;
    return {
      gramas: Number(gramas) || 0,
      kcal: Number((this.kcalBase * fator).toFixed(1)),
      carbo: Number((this.carboBase * fator).toFixed(1)),
      proteina: Number((this.proteinaBase * fator).toFixed(1)),
      gordura: Number((this.gorduraBase * fator).toFixed(1))
    };
  }
}

export class DiarioAlimentar {
  constructor(catalogo = [], consumos = []) {
    this.catalogo = catalogo.map((a) => new Alimento(a));
    this.consumos = consumos;
  }

  buscar(termo) {
    const q = (termo || "").trim().toLowerCase();
    if (!q) return this.catalogo.slice(0, 8);
    return this.catalogo.filter(
      (a) => a.nome.toLowerCase().includes(q) || a.marca.toLowerCase().includes(q)
    );
  }

  adicionarAlimentoAoCatalogo(dados) {
    const novo = new Alimento({
      ...dados,
      id: dados.id || `custom-${Date.now()}`
    });
    this.catalogo.unshift(novo);
    return novo;
  }

  registrarConsumo(alimento, gramas, dataISO = new Date().toISOString().slice(0, 10)) {
    const macros = alimento.calcularParaPeso(gramas);
    const registro = {
      id: `cons-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      data: dataISO,
      alimentoId: alimento.id,
      nome: alimento.nome,
      marca: alimento.marca,
      ...macros
    };
    this.consumos.push(registro);
    return registro;
  }

  resumoDia(dataISO = new Date().toISOString().slice(0, 10)) {
    const itens = this.consumos.filter((c) => c.data === dataISO);
    const totais = itens.reduce(
      (acc, item) => {
        acc.kcal += item.kcal;
        acc.carbo += item.carbo;
        acc.proteina += item.proteina;
        acc.gordura += item.gordura;
        return acc;
      },
      { kcal: 0, carbo: 0, proteina: 0, gordura: 0 }
    );

    return {
      data: dataISO,
      itens,
      kcal: Number(totais.kcal.toFixed(0)),
      carbo: Number(totais.carbo.toFixed(1)),
      proteina: Number(totais.proteina.toFixed(1)),
      gordura: Number(totais.gordura.toFixed(1))
    };
  }

  mediaCaloriasPorData(datas) {
    if (!datas.length) return 0;
    const soma = datas.reduce((acc, d) => acc + this.resumoDia(d).kcal, 0);
    return Number((soma / datas.length).toFixed(0));
  }
}

export class LeitorTabelaNutricional {
  extrairNumero(texto, padroes) {
    for (const regex of padroes) {
      const match = texto.match(regex);
      if (match && match[1]) {
        return Number(match[1].replace(",", "."));
      }
    }
    return null;
  }

  parsearTextoTabela(textoBruto) {
    const limpo = textoBruto.replace(/\s+/g, " ");

    const porcao = this.extrairNumero(limpo, [
      /por[cç][aã]o[^0-9]*(\d+(?:[.,]\d+)?)\s*g/i,
      /(\d+(?:[.,]\d+)?)\s*g\b/i
    ]);

    const kcal = this.extrairNumero(limpo, [
      /(\d+(?:[.,]\d+)?)\s*kcal/i,
      /valor energ[eé]tico[^0-9]*(\d+(?:[.,]\d+)?)/i
    ]);

    const carbo = this.extrairNumero(limpo, [
      /carboidratos?[^0-9]*(\d+(?:[.,]\d+)?)/i
    ]);

    const proteina = this.extrairNumero(limpo, [
      /prote[ií]nas?[^0-9]*(\d+(?:[.,]\d+)?)/i
    ]);

    const gordura = this.extrairNumero(limpo, [
      /gorduras?\s*totais?[^0-9]*(\d+(?:[.,]\d+)?)/i,
      /gorduras?[^0-9]*(\d+(?:[.,]\d+)?)/i
    ]);

    return {
      porcaoBaseGramas: porcao || 100,
      kcalBase: kcal ?? 0,
      carboBase: carbo ?? 0,
      proteinaBase: proteina ?? 0,
      gorduraBase: gordura ?? 0,
      textoBruto
    };
  }

  async lerImagem(arquivoImagem, onProgresso = null) {
    if (!window.Tesseract) {
      throw new Error("Biblioteca de OCR não carregada.");
    }
    const { data } = await window.Tesseract.recognize(arquivoImagem, "por", {
      logger: (m) => {
        if (onProgresso && m.status === "recognizing text") {
          onProgresso(Math.round((m.progress || 0) * 100));
        }
      }
    });
    return this.parsearTextoTabela(data.text || "");
  }
}