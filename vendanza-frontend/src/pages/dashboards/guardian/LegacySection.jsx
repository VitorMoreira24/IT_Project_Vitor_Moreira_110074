/** Placeholder temporário para rotas do professor ainda não migradas. */
export default function LegacySection({ title, description, legacyPath }) {
  return (
    <section className="section-view active">
      <div className="card">
        <h2 style={{ marginTop: 0 }}>{title}</h2>
        {description && <p style={{ color: '#64748b' }}>{description}</p>}
        <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
          Teacher module being migrated to React.
        </p>
        <a href={legacyPath} className="btn-primary" style={{ display: 'inline-block', marginTop: 16, textDecoration: 'none' }}>
          Open legacy version
        </a>
      </div>
    </section>
  );
}
