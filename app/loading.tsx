export default function Loading() {
  return (
    <main className="loading-shell" aria-busy="true" aria-label="Loading CupMarket intelligence">
      <div className="loading-brand skeleton" />
      <div className="loading-grid">
        <div className="loading-hero skeleton" />
        <div className="loading-panel skeleton" />
        <div className="loading-panel skeleton" />
      </div>
    </main>
  );
}
