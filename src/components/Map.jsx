
import { useEffect, useRef } from "react";

import {
  Map as MapLibreMap,
  Marker,
  NavigationControl
} from "maplibre-gl";

import * as THREE from "three";

import "maplibre-gl/dist/maplibre-gl.css";

// ============================================
// VESSEL MOVEMENT
// ============================================

function calculateNextPosition(vessel, seconds) {
  const distance = vessel.speed * 0.514444 * seconds;
  const heading = (vessel.heading * Math.PI) / 180;

  const latitudeChange =
    (distance * Math.cos(heading)) / 111320;

  const longitudeChange =
    (distance * Math.sin(heading)) /
    (111320 * Math.cos(vessel.latitude * Math.PI / 180));

  return {
    latitude: vessel.latitude + latitudeChange,
    longitude: vessel.longitude + longitudeChange
  };
}

// ============================================
// CREATE 3D CONTAINER SHIP
// ============================================

function createShip(vessel) {
  const ship = new THREE.Group();

  // Hull
  const hullShape = new THREE.Shape();

  hullShape.moveTo(-50, -8);
  hullShape.lineTo(35, -8);
  hullShape.lineTo(50, 0);
  hullShape.lineTo(35, 8);
  hullShape.lineTo(-50, 8);
  hullShape.closePath();

  const hull = new THREE.Mesh(
    new THREE.ExtrudeGeometry(hullShape, {
      depth: 5,
      bevelEnabled: false
    }),
    new THREE.MeshBasicMaterial({
      color: "#263d50"
    })
  );

  ship.add(hull);

  // Deck
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(82, 15, 1),
    new THREE.MeshBasicMaterial({
      color: "#8999a5"
    })
  );

  deck.position.set(-3, 0, 5);
  ship.add(deck);

  // Bridge
  const bridge = new THREE.Mesh(
    new THREE.BoxGeometry(11, 13, 9),
    new THREE.MeshBasicMaterial({
      color: "#e5e7eb"
    })
  );

  bridge.position.set(-38, 0, 10);
  ship.add(bridge);

  // Bridge windows
  const windows = new THREE.Mesh(
    new THREE.BoxGeometry(11.2, 13.2, 2),
    new THREE.MeshBasicMaterial({
      color: "#38bdf8"
    })
  );

  windows.position.set(-38, 0, 13);
  ship.add(windows);

  // Container colours
  const containerColors = [
    "#d97706",
    "#2563eb",
    "#dc2626",
    "#16a34a",
    "#64748b",
    "#ca8a04"
  ];

  const materials = containerColors.map(
    (color) => new THREE.MeshBasicMaterial({ color })
  );

  const containerGeometry = new THREE.BoxGeometry(
    12,
    2.5,
    2.5
  );

  const edgeGeometry = new THREE.EdgesGeometry(
    containerGeometry
  );

  const edgeMaterial = new THREE.LineBasicMaterial({
    color: "#17212b"
  });

  // Container sections for this vessel
  const stackCount = vessel.containerStacks || 4;

  for (let stack = 0; stack < stackCount; stack++) {
    const x =
      stackCount === 1
        ? 0
        : -27 + stack * (54 / (stackCount - 1));

    // Three rows across the vessel
    for (let row = 0; row < 3; row++) {
      const y = (row - 1) * 2.7;

      // Two container levels
      for (let level = 0; level < 2; level++) {
        const container = new THREE.Mesh(
          containerGeometry,
          materials[
            (stack + row + level) % materials.length
          ]
        );

        container.position.set(
          x,
          y,
          6.7 + level * 2.6
        );

        ship.add(container);

        const edges = new THREE.LineSegments(
          edgeGeometry,
          edgeMaterial
        );

        edges.position.copy(container.position);
        ship.add(edges);
      }
    }
  }

  return ship;
}

// ============================================
// MAIN MAP
// ============================================

export default function Map({
  vessels,
  selectedVessel,
  onSelect,
  onPositionUpdate
}) {
  const mapContainer = useRef(null);
  const mapRef = useRef(null);

  const markersRef = useRef({});
  const positionsRef = useRef({});

  // Keep the latest selection accessible inside map effects
  const selectedVesselRef = useRef(selectedVessel);
  selectedVesselRef.current = selectedVessel;

  // ==========================================
  // INITIALIZE MAP
  // ==========================================

  useEffect(() => {
    if (!mapContainer.current) return;

    const map = new MapLibreMap({
      container: mapContainer.current,

      style: {
        version: 8,

        sources: {
          osm: {
            type: "raster",
            tiles: [
              "https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            ],
            tileSize: 256,
            attribution: "© OpenStreetMap contributors"
          }
        },

        layers: [
          {
            id: "osm-layer",
            type: "raster",
            source: "osm"
          }
        ]
      },

      center: [85, 8],
      zoom: 3.4,
      pitch: 0,
      bearing: 0,
      minZoom: 2,
      maxZoom: 19
    });

    mapRef.current = map;

    map.addControl(
      new NavigationControl(),
      "bottom-right"
    );

    // ========================================
    // INITIAL POSITIONS
    // ========================================

    vessels.forEach((vessel) => {
      positionsRef.current[vessel.id] = {
        latitude: vessel.latitude,
        longitude: vessel.longitude
      };
    });

    // ========================================
    // CREATE MAP MARKERS
    // ========================================

    vessels.forEach((vessel) => {
      const element = document.createElement("div");

      element.className = "vessel-marker";

      element.style.setProperty(
        "--vessel-color",
        vessel.color
      );

      const pulse = document.createElement("div");
      pulse.className = "marker-pulse";

      const core = document.createElement("div");
      core.className = "marker-core";

      core.style.setProperty(
        "--vessel-color",
        vessel.color
      );

      const arrow = document.createElement("span");

      arrow.className = "vessel-arrow";
      arrow.textContent = "▲";

      arrow.style.transform =
        `rotate(${vessel.heading}deg)`;

      core.appendChild(arrow);

      const label = document.createElement("div");

      label.className = "marker-label";
      label.textContent = vessel.name;

      element.append(pulse, core, label);

      const marker = new Marker({
        element,
        anchor: "center"
      })
        .setLngLat([
          vessel.longitude,
          vessel.latitude
        ])
        .addTo(map);

      markersRef.current[vessel.id] = marker;

      element.addEventListener("click", (event) => {
        event.stopPropagation();

        // Freeze vessel positions before selecting
        onSelect(vessel);
      });
    });

    // ========================================
    // THREE.JS OVERLAY
    // ========================================

    let width = mapContainer.current.clientWidth;
    let height = mapContainer.current.clientHeight;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true
    });

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 2)
    );

    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);

    renderer.domElement.className =
      "three-vessel-overlay";

    mapContainer.current.appendChild(
      renderer.domElement
    );

    const scene = new THREE.Scene();

    // Camera looks down at an angle.
    // Z represents the height of the containers.
    const camera = new THREE.OrthographicCamera(
      -width / 2,
      width / 2,
      height / 2,
      -height / 2,
      0.1,
      3000
    );

    camera.up.set(0, 0, 1);

    camera.position.set(0, -300, 1000);
    camera.lookAt(0, 0, 0);

    camera.updateProjectionMatrix();

    // Create all ships
    const shipGroups = {};

    vessels.forEach((vessel) => {
      const ship = createShip(vessel);

      ship.visible = false;

      scene.add(ship);

      shipGroups[vessel.id] = ship;
    });

    // ========================================
    // RESIZE
    // ========================================

    function resizeRenderer() {
      width = mapContainer.current.clientWidth;
      height = mapContainer.current.clientHeight;

      renderer.setSize(width, height);

      camera.left = -width / 2;
      camera.right = width / 2;
      camera.top = height / 2;
      camera.bottom = -height / 2;

      camera.position.set(0, -300, 1000);
      camera.up.set(0, 0, 1);
      camera.lookAt(0, 0, 0);

      camera.updateProjectionMatrix();
    }

    map.on("resize", resizeRenderer);

    // ========================================
    // RENDER SELECTED 3D SHIP
    // ========================================

    function renderShips() {
      const selected = selectedVesselRef.current;

      const zoom = map.getZoom();

      const showShip = Boolean(selected) && zoom >= 13.5;

      mapContainer.current?.classList.toggle(
        "ship-close-up",
        showShip
      );

      // Hide every ship except the selected one
      vessels.forEach((vessel) => {
        const ship = shipGroups[vessel.id];

        if (!ship) return;

        ship.visible =
          showShip && vessel.id === selected?.id;
      });

      if (!showShip) {
        renderer.clear();
        return;
      }

      const vessel = vessels.find(
        (item) => item.id === selected.id
      );

      const ship = shipGroups[selected.id];

      const position = positionsRef.current[selected.id];

      if (!vessel || !ship || !position) return;

      // Convert vessel location to screen position
      const point = map.project([
        position.longitude,
        position.latitude
      ]);

      // Position the ship at the selected vessel
      ship.position.set(
        point.x - width / 2,
        height / 2 - point.y,
        0
      );

      // Make the ship grow as the camera zooms in
      const scale = THREE.MathUtils.clamp(
        (zoom - 13) * 0.36,
        0.3,
        1.25
      );

      ship.scale.setScalar(scale);

      // Orient ship based on its heading
      ship.rotation.z =
        ((90 - vessel.heading) * Math.PI) / 180;

      renderer.clear();
      renderer.render(scene, camera);
    }

    // ========================================
    // ANIMATION LOOP
    // ========================================

    let animationFrame;

    function animate() {
      renderShips();

      animationFrame =
        requestAnimationFrame(animate);
    }

    animate();

    // ========================================
    // VESSEL MOVEMENT
    // ========================================

    const movementInterval = setInterval(() => {

      // IMPORTANT:
      // Stop ALL vessel movement when one is selected.
      if (selectedVesselRef.current) return;

      vessels.forEach((vessel) => {
        const current =
          positionsRef.current[vessel.id];

        if (!current) return;

        const next = calculateNextPosition(
          {
            ...vessel,
            ...current
          },
          2
        );

        // Keep longitude within map boundaries
        if (next.longitude > 180) {
          next.longitude -= 360;
        }

        if (next.longitude < -180) {
          next.longitude += 360;
        }

        positionsRef.current[vessel.id] = next;

        markersRef.current[vessel.id]?.setLngLat([
          next.longitude,
          next.latitude
        ]);

        onPositionUpdate({
          ...vessel,
          ...next
        });
      });

    }, 2000);

    // ========================================
    // CLEANUP
    // ========================================

    return () => {
      clearInterval(movementInterval);

      cancelAnimationFrame(animationFrame);

      map.remove();

      renderer.dispose();

      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(
          renderer.domElement
        );
      }

      Object.values(shipGroups).forEach((ship) => {
        ship.traverse((object) => {
          if (object.geometry) {
            object.geometry.dispose();
          }

          if (object.material) {
            const materials = Array.isArray(object.material)
              ? object.material
              : [object.material];

            materials.forEach((material) => {
              material.dispose();
            });
          }
        });
      });

      mapRef.current = null;
      markersRef.current = {};
      positionsRef.current = {};
    };
  }, [vessels, onSelect, onPositionUpdate]);

  // ==========================================
  // CAMERA MOVEMENT
  // ==========================================

  useEffect(() => {
    const map = mapRef.current;

    if (!map) return;

    if (!selectedVessel) {
      map.flyTo({
        center: [85, 8],
        zoom: 3.4,
        pitch: 0,
        bearing: 0,
        speed: 1.5,
        curve: 1.4,
        essential: true
      });

      return;
    }

    // Use the frozen vessel position
    const position =
      positionsRef.current[selectedVessel.id];

    if (!position) return;

    map.flyTo({
      center: [
        position.longitude,
        position.latitude
      ],

      zoom: 16.5,

      pitch: 55,

      bearing: 0,

      speed: 1.5,

      curve: 1.4,

      essential: true
    });
  }, [selectedVessel?.id]);

  return (
    <div
      ref={mapContainer}
      className="map-container"
    />
  );
}
