
import { useCallback, useState } from "react";

import Map from "./components/Map";
import Sidebar from "./components/Sidebar";
import VesselPanel from "./components/VesselPanel";

import { vessels as initialVessels } from "./data/vessels";

import "./App.css";

function App() {
  const [vessels, setVessels] = useState(initialVessels);

  const [selectedVessel, setSelectedVessel] = useState(null);

  // Select vessel
  const handleSelect = useCallback((vessel) => {
    setSelectedVessel(vessel);
  }, []);

  // Update vessel coordinates
  const handlePositionUpdate = useCallback((updatedVessel) => {
    setVessels((current) =>
      current.map((vessel) =>
        vessel.id === updatedVessel.id
          ? { ...vessel, ...updatedVessel }
          : vessel
      )
    );

    // Update selected vessel without retriggering
    // the map zoom for every position update
    setSelectedVessel((current) =>
      current?.id === updatedVessel.id
        ? { ...current, ...updatedVessel }
        : current
    );
  }, []);

  return (
    <main className="app">

      <Map
        vessels={initialVessels}
        selectedVessel={selectedVessel}
        onSelect={handleSelect}
        onPositionUpdate={handlePositionUpdate}
      />

      <Sidebar
        vessels={vessels}
        selectedVessel={selectedVessel}
        onSelect={handleSelect}
      />

      <div className="top-bar">

        <div>
          <span className="top-label">
            GLOBAL OPERATIONS
          </span>

          <h1>Vessel Tracker</h1>
        </div>

        <div className="live-status">
          <span className="live-dot" />
          LIVE MONITORING
        </div>

      </div>

      <div className="map-controls">

        <div className="map-indicator">
          <span className="live-dot" />
          {vessels.length} VESSELS TRANSMITTING
        </div>

        <button
          onClick={() => setSelectedVessel(null)}
          className="reset-btn"
        >
          GLOBAL VIEW ↗
        </button>

      </div>

      <VesselPanel
        vessel={selectedVessel}
        onClose={() => setSelectedVessel(null)}
      />

      <div className="coordinates">
        GLOBAL MARITIME NETWORK / SIMULATED AIS DATA
      </div>

    </main>
  );
}

export default App;
