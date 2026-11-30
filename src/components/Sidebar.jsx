
export default function Sidebar({
  vessels,
  selectedVessel,
  onSelect
}) {
  return (
    <aside className="sidebar">

      <div className="brand">
        <div className="brand-icon">✦</div>

        <div>
          <h2>VESSEL TRACKER</h2>
          <span>MARITIME INTELLIGENCE</span>
        </div>
      </div>

      <div className="sidebar-section">

        <div className="section-heading">
          <span>ACTIVE VESSELS</span>
          <span className="count">{vessels.length}</span>
        </div>

        {vessels.map((vessel) => (
          <div
            key={vessel.id}
            className={`vessel-item ${
              selectedVessel?.id === vessel.id
                ? "active"
                : ""
            }`}
            onClick={() => onSelect(vessel)}
          >
            <div
              className="vessel-dot"
              style={{
                background: vessel.color
              }}
            />

            <div className="vessel-info">
              <strong>{vessel.name}</strong>
              <span>
                {vessel.id} · {vessel.type}
              </span>
            </div>

            <span className="online-dot" />
          </div>
        ))}

      </div>

      <div className="sidebar-footer">
        <span className="live-dot" />
        SYSTEM ONLINE
      </div>

    </aside>
  );
}
