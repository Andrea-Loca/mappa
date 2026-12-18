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

    // Trova il livello degli edifici (o risale al contenitore partendo dal primo edificio)
    const primoEdificio = svgRoot.querySelector("#edificio-uffici");
    const targetLayer = svgRoot.querySelector("#layer-edifici") || (primoEdificio ? primoEdificio.closest("g") : null);

    if (targetLayer && targetLayer.parentNode === svgRoot) {
      svgRoot.insertBefore(gDinamico, targetLayer);
    } else if (primoEdificio) {
      primoEdificio.parentNode.insertBefore(gDinamico, primoEdificio);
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

if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('./sw.js', { scope: './' });
    } catch (errore) {
      console.error('Registrazione Service Worker fallita:', errore);
    }
  });
}