document.addEventListener("DOMContentLoaded", () => {
  caricaMappaSVG();
  caricaLocaliJSON();
});

async function caricaMappaSVG() {
  const risposta = await fetch("mappa.svg");
  document.getElementById("mappa-container").innerHTML = await risposta.text();
}

async function caricaLocaliJSON() {
  const risposta = await fetch("locali.json");
  const locali = await risposta.json();

  const selectDa = document.getElementById("select-da");
  const selectA = document.getElementById("select-a");

  locali.forEach(l => {
    selectDa.innerHTML += `<option value="${l.id}">${l.nome}</option>`;
    selectA.innerHTML += `<option value="${l.id}">${l.nome}</option>`;
  });
}

async function aggiornaEvidenziazione() {
  rimuoviSelezioniPrecedenti();

  const idPartenza = document.getElementById("select-da").value;
  const idDestinazione = document.getElementById("select-a").value;

  if (idPartenza) document.getElementById(idPartenza)?.classList.add("attivo-partenza");
  if (idDestinazione) document.getElementById(idDestinazione)?.classList.add("attivo-destinazione");

  // Calcolo e tracciamento del percorso con Dijkstra
  if (idPartenza && idDestinazione) {
    try {
      const risposta = await fetch("grafo.json");
      const grafo = await risposta.json();

      const percorsoNodi = calcolaDijkstra(grafo, idPartenza, idDestinazione);

      if (percorsoNodi.length > 0) {
        disegnaPercorsoAnimato(percorsoNodi);
      }
    } catch (errore) {
      console.error("Errore nel calcolo del percorso:", errore);
    }
  }
}

// Funzione che legge le coordinate direttamente dagli elementi dell'SVG
function ottieniCoordinateNodo(idNodo) {
  const elemento = document.getElementById(idNodo);
  if (!elemento) return null;

  if (elemento.tagName.toLowerCase() === "circle") {
    return `${elemento.getAttribute("cx")},${elemento.getAttribute("cy")}`;
  }

  const rect = elemento.querySelector("rect") || elemento;
  const x = parseFloat(rect.getAttribute("x")) + parseFloat(rect.getAttribute("width")) / 2;
  const y = parseFloat(rect.getAttribute("y")) + parseFloat(rect.getAttribute("height")) / 2;

  return `${x},${y}`;
}

// Disegno della poligonale inserita tra le strade e gli edifici
function disegnaPercorsoAnimato(nodi) {
  const svgRoot = document.querySelector("#mappa-container svg");
  if (!svgRoot) return;

  const puntiStringa = nodi
    .map(id => ottieniCoordinateNodo(id))
    .filter(Boolean)
    .join(" ");

  if (puntiStringa) {
    const gDinamico = document.createElementNS("http://www.w3.org/2000/svg", "g");
    gDinamico.id = "layer-percorso-dinamico";

    const polyline = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    polyline.setAttribute("points", puntiStringa);
    polyline.setAttribute("class", "percorso-animato");

    gDinamico.appendChild(polyline);

    // Inseriamo il percorso dinamico esattamente prima del layer edifici
    const layerEdifici = svgRoot.querySelector("#layer-edifici");
    if (layerEdifici) {
      svgRoot.insertBefore(gDinamico, layerEdifici);
    } else {
      svgRoot.appendChild(gDinamico);
    }
  }
}

function rimuoviSelezioniPrecedenti() {
  document.querySelectorAll(".attivo-destinazione, .attivo-partenza").forEach(el => {
    el.classList.remove("attivo-destinazione", "attivo-partenza");
  });
  document.querySelector("#layer-percorso-dinamico")?.remove();
}

function selezionaDaMappa(idEdificio) {
  const selectDa = document.getElementById("select-da");
  const selectA = document.getElementById("select-a");

  if (!selectDa.value) {
    selectDa.value = idEdificio;
  } else if (!selectA.value && selectDa.value !== idEdificio) {
    selectA.value = idEdificio;
  } else {
    selectDa.value = idEdificio;
    selectA.value = "";
  }

  aggiornaEvidenziazione();
}