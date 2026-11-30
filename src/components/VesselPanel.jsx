
export default function VesselPanel({
  vessel,
  onClose
}) {
  if (!vessel) return null;

  return (
    <div className="vessel-panel">

      <div className="panel-header">
        <div>
          <span className="eyebrow">
            VESSEL INFORMATION
          </span>

          <h2>{vessel.name}</h2>

          <span className="imo">
            {vessel.imo}
          </span>
        </div>

        <button
          className="close-btn"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      <div className="status">
        <span className="live-dot" />
        {vessel.status}
      </div>

      <div className="speed-card">
        <span>VESSEL SPEED</span>

        <strong>
          {vessel.speed}
          <small> knots</small>
        </strong>

        <span>
          Heading {vessel.heading}°
        </span>
      </div>

      <div className="details-grid">

        <div>
          <span>VESSEL TYPE</span>
          <strong>{vessel.type}</strong>
        </div>

        <div>
          <span>VESSEL ID</span>
          <strong>{vessel.id}</strong>
        </div>

        <div>
          <span>ORIGIN</span>
          <strong>{vessel.origin}</strong>
        </div>

        <div>
          <span>DESTINATION</span>
          <strong>{vessel.destination}</strong>
        </div>

        <div>
          <span>LATITUDE</span>
          <strong>
            {Number(vessel.latitude).toFixed(4)}°
          </strong>
        </div>

        <div>
          <span>LONGITUDE</span>
          <strong>
            {Number(vessel.longitude).toFixed(4)}°
          </strong>
        </div>

      </div>

      <div className="eta">
        <span>ESTIMATED ARRIVAL</span>
        <strong>{vessel.eta}</strong>
      </div>

    </div>
  );
}
