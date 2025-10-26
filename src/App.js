import React, { useState, useEffect } from 'react';
import './App.css';

function SearchBar({ value, onChange, onSearch }) {
  return (
    <div id="app-buscador" className="search-bar">
      <label htmlFor="search-input" className="visually-hidden">Término de búsqueda</label>
      <input
        id="search-input"
        className="search-input"
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder="Ejemplo: object oriented programming"
      />
      <button className="btn primary" onClick={() => onSearch(0)}>Buscar</button>
    </div>
  );
}

function ArticleCard({ item }) {
  return (
    <article className="card">
      <div className="card-body">
        <h3 className="card-title">{item.title}</h3>
        <p className="card-meta"><strong>Autor:</strong> {item.authors}</p>
        <p className="card-meta"><strong>Publicación:</strong> {item.journal}</p>
        {item.abs && <p className="card-abstract">{item.abs}{item.abs.length === 300 ? '…' : ''}</p>}
        <a className="card-link" href={item.href} target="_blank" rel="noopener noreferrer">Leer artículo completo</a>
      </div>
    </article>
  );
}

function Pagination({ page, totalPages, totalItems, onPage }) {
  if (totalPages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Paginación">
      <button className="btn" onClick={() => onPage(page - 1)} disabled={page === 0}>Anterior</button>
      <span className="pagination-info">Página {page + 1} de {totalPages} — {totalItems} resultados</span>
      <button className="btn" onClick={() => onPage(page + 1)} disabled={page >= totalPages - 1}>Siguiente</button>
    </nav>
  );
}

function App() {
  // bandera para que scripts legacy puedan detectar la SPA
  useEffect(() => { window.__REACT_APP_RUNNING = true; }, []);

  const [query, setQuery] = useState('object oriented programming');
  const [results, setResults] = useState([]);
  const [numFound, setNumFound] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const rows = 10;

  useEffect(() => { buscar(0); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  async function buscar(p = 0) {
    const q = (query || 'object oriented programming').trim();
    setLoading(true); setError(null); setResults([]); setNumFound(0);

    const params = new URLSearchParams({
      q: `title:${q}`,
      wt: 'json',
      fl: 'id,title_display,author_display,journal,abstract',
      rows: String(rows),
      start: String(p * rows),
    });

    try {
      const res = await fetch(`https://api.plos.org/search?${params.toString()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
      const datos = await res.json();
      const docs = datos?.response?.docs || [];
      const found = datos?.response?.numFound || 0;

      setNumFound(found);
      setPage(p);

      const parsed = docs.map(doc => {
        const title = doc.title_display || 'Sin título';
        const authors = Array.isArray(doc.author_display) ? doc.author_display.join(', ') : (doc.author_display || 'Desconocido');
        const journal = doc.journal || 'Desconocida';
        let abs = '';
        if (doc.abstract) {
          abs = Array.isArray(doc.abstract) ? doc.abstract.join(' ') : String(doc.abstract);
          abs = abs.replace(/\s+/g, ' ').trim().slice(0, 300);
        }
        let href = '#';
        if (typeof doc.id === 'string') href = doc.id.startsWith('http') ? doc.id : `https://doi.org/${doc.id}`;
        return { title, authors, journal, abs, href };
      });

      setResults(parsed);
    } catch (err) {
      console.error('Error al consumir PLOS API:', err);
      setError('Error al cargar los datos. Revisa la consola.');
    } finally {
      setLoading(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(numFound / rows));

  return (
    <div className="app-container">
      <header className="app-header">
        <h1 className="app-title">Buscador de artículos — PLOS</h1>
        <p className="app-subtitle">Busca títulos de artículos científicos. Usa palabras clave claras para mejores resultados.</p>
      </header>

      <main className="app-main">
        <SearchBar value={query} onChange={setQuery} onSearch={buscar} />

        <section id="resultados" className="results">
          {loading && <div className="status loading">Cargando resultados…</div>}
          {error && <div className="status error">{error}</div>}
          {!loading && !error && results.length === 0 && <div className="status empty">No se encontraron artículos.</div>}

          <div className="results-list">
            {results.map((r, i) => <ArticleCard key={i} item={r} />)}
          </div>
        </section>

        <Pagination page={page} totalPages={totalPages} totalItems={numFound} onPage={buscar} />
      </main>

      <footer className="app-footer">Datos proporcionados por PLOS API — <small>Interfaz sencilla y responsiva</small></footer>
    </div>
  );
}

export default App;
