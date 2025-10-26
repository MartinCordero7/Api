// Nota: este script es legacy para la versión estática. Si estás usando la App React (src/App.js),
// el bundle de React no necesita este archivo; lo dejamos en modo seguro para no interferir.

(function () {
  // Sólo ejecuta si el markup clásico está presente (no en la SPA React).
  if (!document.getElementById('buscador') || typeof window.React !== 'undefined') return;

  function buscar(page = 0) {
    const query = (document.getElementById("busqueda").value || "object oriented programming").trim();
    const resultadosEl = document.getElementById("resultados");
    const pagEl = document.getElementById("paginacion");

    const rows = 10;
    const start = page * rows;

    resultadosEl.innerHTML = "<p>Cargando resultados...</p>";
    pagEl.innerHTML = "";

    const params = new URLSearchParams({
      q: `title:${query}`,
      wt: "json",
      fl: "id,title_display,author_display,journal,abstract",
      rows: String(rows),
      start: String(start)
    });

    const url = `https://api.plos.org/search?${params.toString()}`;

    fetch(url)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
        return res.json();
      })
      .then(datos => {
        const docs = datos?.response?.docs || [];
        const numFound = datos?.response?.numFound || 0;

        if (docs.length === 0) {
          resultadosEl.innerHTML = "<p>No se encontraron artículos.</p>";
          pagEl.innerHTML = "";
          return;
        }

        const articulos = docs.map(doc => {
          const title = doc.title_display || "Sin título";
          const authors = Array.isArray(doc.author_display) ? doc.author_display.join(", ") : (doc.author_display || "Desconocido");
          const journal = doc.journal || "Desconocida";
          let abs = "";
          if (doc.abstract) {
            if (Array.isArray(doc.abstract)) abs = doc.abstract.join(" ");
            else abs = String(doc.abstract);
            abs = abs.replace(/\s+/g, ' ').trim().slice(0, 300);
          }

          let href = "#";
          if (typeof doc.id === "string") {
            if (doc.id.startsWith("http")) href = doc.id;
            else href = `https://doi.org/${doc.id}`;
          }

          return `
            <div class="articulo">
              <h3>${title}</h3>
              <p><strong>Autor:</strong> ${authors}</p>
              <p><strong>Publicación:</strong> ${journal}</p>
              ${abs ? `<p>${abs}${abs.length === 300 ? '…' : ''}</p>` : ''}
              <a href="${href}" target="_blank" rel="noopener">Leer artículo completo</a>
            </div>
          `;
        }).join("");

        resultadosEl.innerHTML = articulos;

        const totalPages = Math.max(1, Math.ceil(numFound / rows));
        const currentPage = page;
        if (totalPages > 1) {
          const prevDisabled = currentPage === 0 ? "disabled" : "";
          const nextDisabled = currentPage >= totalPages - 1 ? "disabled" : "";
          pagEl.innerHTML = `
            <button id="prevBtn" ${prevDisabled}>Anterior</button>
            <span style="margin:0 12px;">Página ${currentPage + 1} de ${totalPages} (total ${numFound})</span>
            <button id="nextBtn" ${nextDisabled}>Siguiente</button>
          `;
          document.getElementById("prevBtn").addEventListener("click", () => buscar(currentPage - 1));
          document.getElementById("nextBtn").addEventListener("click", () => buscar(currentPage + 1));
        } else {
          pagEl.innerHTML = "";
        }

      })
      .catch(error => {
        resultadosEl.innerHTML = "<p>Error al cargar los datos. Revisa la consola.</p>";
        console.error("Error al consumir PLOS API:", error);
      });
  }

  // Ejecuta una búsqueda inicial por defecto al cargar la página
  window.addEventListener('load', () => buscar(0));
})();