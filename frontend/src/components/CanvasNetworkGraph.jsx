import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";

const COLORS = {
  selected: "#3b82f6",
  supplier: "#f59e0b",
  customer: "#14b8a6",
  both: "#a855f7",
  indirect: "#64748b"
};

function CanvasNetworkGraph({ network, onSelectCompany }) {

  const canvasRef = useRef(null);
  const zoomRef = useRef(null);
  const redrawRef = useRef(null);

  const [selectedRelationship, setSelectedRelationship] =
    useState(null);

  useEffect(() => {

    if (!network || !canvasRef.current) return;

    setSelectedRelationship(null);

    // ==========================================
    // 1. PERFORMANCE TRACKING
    // ==========================================

    const startTime = performance.now();

    let firstFrameTime = null;
    let previousFrameTime = null;
    let totalFrameDuration = 0;
    let frameCount = 0;
    let animationFrameId = null;
    let measuring = Boolean(network.synthetic);

    function measureFrame(timestamp) {

      if (!measuring) return;

      if (previousFrameTime !== null) {

        totalFrameDuration +=
          timestamp - previousFrameTime;

        frameCount++;

      }

      previousFrameTime = timestamp;

      animationFrameId =
        requestAnimationFrame(measureFrame);

    }

    if (measuring) {

      animationFrameId =
        requestAnimationFrame(measureFrame);

    }

    // ==========================================
    // 2. INITIALIZE CANVAS
    // ==========================================

    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");

    const width = canvas.clientWidth || 900;
    const height = 500;

    const pixelRatio = window.devicePixelRatio || 1;

    canvas.width = width * pixelRatio;
    canvas.height = height * pixelRatio;

    let transform = d3.zoomIdentity;

    let activeNode = null;
    let activeLink = null;

    // ==========================================
    // 3. PREPARE NETWORK DATA
    // ==========================================

    const nodes = network.nodes.map(node => ({
      ...node
    }));

    const links = network.edges.map(edge => ({
      ...edge
    }));

    const selectedNode = nodes.find(
      node =>
        node.name?.toLowerCase() ===
        network.selected_company?.toLowerCase()
    );

    const selectedId = selectedNode?.id;

    const suppliers = new Set();
    const customers = new Set();

    links.forEach(edge => {

      if (edge.target === selectedId) {
        suppliers.add(edge.source);
      }

      if (edge.source === selectedId) {
        customers.add(edge.target);
      }

    });

    function getRole(node) {

      if (node.id === selectedId) {
        return "selected";
      }

      if (
        suppliers.has(node.id) &&
        customers.has(node.id)
      ) {
        return "both";
      }

      if (suppliers.has(node.id)) {
        return "supplier";
      }

      if (customers.has(node.id)) {
        return "customer";
      }

      return "indirect";

    }

    // Cache frequently used properties

    nodes.forEach(node => {

      node.role = getRole(node);

      node.color = COLORS[node.role];

      node.radius =
        node.id === selectedId ? 12 : 5;

    });

    // ==========================================
    // 4. OPTIMIZED FORCE SIMULATION
    // ==========================================

    const simulation = d3.forceSimulation(nodes)

      .force(
        "link",
        d3.forceLink(links)
          .id(d => d.id)
          .distance(65)
          .strength(0.15)
      )

      .force(
        "charge",
        d3.forceManyBody()
          .strength(-45)
          .theta(1.2)
          .distanceMax(350)
      )

      .force(
        "center",
        d3.forceCenter(width / 2, height / 2)
      )

      .force(
        "collision",
        d3.forceCollide(d => d.radius + 3)
          .iterations(1)
      )

      .alphaDecay(0.045)

      .velocityDecay(0.5);

    // ==========================================
    // 5. VIEWPORT CHECK
    // ==========================================

    function isVisible(node, margin = 30) {

      const x = transform.applyX(node.x);
      const y = transform.applyY(node.y);

      return (
        x >= -margin &&
        x <= width + margin &&
        y >= -margin &&
        y <= height + margin
      );

    }

    // ==========================================
    // 6. DRAW DIRECTIONAL ARROWS
    // ==========================================

    function drawArrow(link) {

      const source = link.source;
      const target = link.target;

      const dx = target.x - source.x;
      const dy = target.y - source.y;

      const distance = Math.hypot(dx, dy);

      if (distance < 1) return;

      const ux = dx / distance;
      const uy = dy / distance;

      const endX =
        target.x - ux * (target.radius + 2);

      const endY =
        target.y - uy * (target.radius + 2);

      const arrowSize = 5;

      context.moveTo(endX, endY);

      context.lineTo(
        endX - arrowSize * ux + arrowSize * 0.5 * uy,
        endY - arrowSize * uy - arrowSize * 0.5 * ux
      );

      context.lineTo(
        endX - arrowSize * ux - arrowSize * 0.5 * uy,
        endY - arrowSize * uy + arrowSize * 0.5 * ux
      );

      context.closePath();

    }

    // ==========================================
    // 7. CANVAS RENDERING
    // ==========================================

    function draw() {

      context.setTransform(
        pixelRatio, 0, 0, pixelRatio, 0, 0
      );

      context.clearRect(0, 0, width, height);

      context.save();

      context.translate(
        transform.x,
        transform.y
      );

      context.scale(
        transform.k,
        transform.k
      );

      // Draw relationships in one batch

      context.beginPath();

      context.strokeStyle = "#64748b";
      context.globalAlpha = 0.35;
      context.lineWidth = 0.8 / transform.k;

      links.forEach(link => {

        context.moveTo(
          link.source.x,
          link.source.y
        );

        context.lineTo(
          link.target.x,
          link.target.y
        );

      });

      context.stroke();

      context.globalAlpha = 1;

      // Draw arrows when sufficiently zoomed in

      if (transform.k >= 1.5) {

        context.beginPath();

        context.fillStyle = "#94a3b8";

        links.forEach(link => {

          if (isVisible(link.target)) {
            drawArrow(link);
          }

        });

        context.fill();

      }

      // Highlight selected relationship

      if (activeLink) {

        context.beginPath();

        context.strokeStyle = "#ffffff";
        context.lineWidth = 3 / transform.k;

        context.moveTo(
          activeLink.source.x,
          activeLink.source.y
        );

        context.lineTo(
          activeLink.target.x,
          activeLink.target.y
        );

        context.stroke();

        context.beginPath();

        context.fillStyle = "#ffffff";

        drawArrow(activeLink);

        context.fill();

      }

      // Draw visible company nodes

      nodes.forEach(node => {

        if (!isVisible(node)) return;

        context.beginPath();

        context.arc(
          node.x,
          node.y,
          node.radius,
          0,
          Math.PI * 2
        );

        context.fillStyle = node.color;

        context.fill();

        if (
          node.id === selectedId ||
          node === activeNode
        ) {

          context.strokeStyle = "#ffffff";

          context.lineWidth =
            2 / transform.k;

          context.stroke();

        }

      });

      // Dynamic labels

      context.fillStyle = "#e2e8f0";

      context.font =
        `${12 / transform.k}px sans-serif`;

      nodes.forEach(node => {

        if (!isVisible(node)) return;

        const showLabel =
          node.id === selectedId ||
          node === activeNode ||
          transform.k >= 2.5;

        if (!showLabel) return;

        context.fillText(
          node.name,
          node.x + node.radius + 4,
          node.y + 4 / transform.k
        );

      });

      context.restore();

      if (
        network.synthetic &&
        firstFrameTime === null
      ) {

        firstFrameTime =
          performance.now() - startTime;

      }

    }

    redrawRef.current = draw;

    // ==========================================
    // 8. ZOOM AND PAN
    // ==========================================

    const canvasSelection = d3.select(canvas);

    const zoom = d3.zoom()

      .scaleExtent([0.05, 8])

      .on("zoom", event => {

        transform = event.transform;

        draw();

      });

    zoomRef.current = zoom;

    canvasSelection.call(zoom);

    canvasSelection.call(
      zoom.transform,
      d3.zoomIdentity
    );

    // ==========================================
    // 9. NODE DETECTION
    // ==========================================

    function findNode(event) {

      const [mouseX, mouseY] =
        d3.pointer(event, canvas);

      const [x, y] =
        transform.invert([mouseX, mouseY]);

      let closest = null;
      let minimumDistance = Infinity;

      for (const node of nodes) {

        const distance = Math.hypot(
          node.x - x,
          node.y - y
        );

        if (
          distance <= node.radius + 5 / transform.k &&
          distance < minimumDistance
        ) {

          closest = node;
          minimumDistance = distance;

        }

      }

      return closest;

    }

    // ==========================================
    // 10. RELATIONSHIP DETECTION
    // ==========================================

    function distanceToSegment(
      px, py, x1, y1, x2, y2
    ) {

      const dx = x2 - x1;
      const dy = y2 - y1;

      const lengthSquared =
        dx * dx + dy * dy;

      if (lengthSquared === 0) {

        return Math.hypot(
          px - x1,
          py - y1
        );

      }

      const t = Math.max(
        0,
        Math.min(
          1,
          (
            (px - x1) * dx +
            (py - y1) * dy
          ) / lengthSquared
        )
      );

      return Math.hypot(
        px - (x1 + t * dx),
        py - (y1 + t * dy)
      );

    }

    function findLink(event) {

      const [mouseX, mouseY] =
        d3.pointer(event, canvas);

      const [x, y] =
        transform.invert([mouseX, mouseY]);

      let closest = null;

      let minimumDistance =
        5 / transform.k;

      for (const link of links) {

        const distance = distanceToSegment(
          x,
          y,
          link.source.x,
          link.source.y,
          link.target.x,
          link.target.y
        );

        if (distance < minimumDistance) {

          closest = link;

          minimumDistance = distance;

        }

      }

      return closest;

    }

    // ==========================================
    // 11. CLICK INTERACTION
    // ==========================================

    canvasSelection.on("click.graph", event => {

      if (event.defaultPrevented) return;

      const clickedNode = findNode(event);

      if (clickedNode) {

        activeNode = clickedNode;
        activeLink = null;

        setSelectedRelationship(null);

        onSelectCompany?.({
          ...clickedNode
        });

        draw();

        return;

      }

      const clickedLink = findLink(event);

      if (clickedLink) {

        activeLink = clickedLink;
        activeNode = null;

        setSelectedRelationship({

          supplier: clickedLink.source.name,

          customer: clickedLink.target.name,

          description: clickedLink.what,

          source: clickedLink.source_name,

          url: clickedLink.url

        });

        draw();

        return;

      }

      activeNode = null;
      activeLink = null;

      setSelectedRelationship(null);

      draw();

    });

    // ==========================================
    // 12. NODE DRAGGING
    // ==========================================

    const drag = d3.drag()

      .subject(event => {

        const node = findNode(event.sourceEvent);

        if (!node) return null;

        return {
          node,
          x: transform.applyX(node.x),
          y: transform.applyY(node.y)
        };

      })

      .on("start", event => {

        const node = event.subject.node;

        if (!event.active) {

          simulation
            .alphaTarget(0.2)
            .restart();

        }

        node.fx = node.x;
        node.fy = node.y;

      })

      .on("drag", event => {

        const node = event.subject.node;

        const [x, y] =
          transform.invert([event.x, event.y]);

        node.fx = x;
        node.fy = y;

        draw();

      })

      .on("end", event => {

        const node = event.subject.node;

        if (!event.active) {
          simulation.alphaTarget(0);
        }

        node.fx = null;
        node.fy = null;

      });

    canvasSelection.call(drag);

    // ==========================================
    // 13. SIMULATION RENDERING
    // ==========================================

    simulation.on("tick", draw);

    simulation.on("end", () => {

      draw();

      if (!network.synthetic || !measuring) {
        return;
      }

      measuring = false;

      if (animationFrameId !== null) {

        cancelAnimationFrame(animationFrameId);

      }

      const simulationDuration =
        performance.now() - startTime;

      const averageFrameDuration =
        frameCount > 0
          ? totalFrameDuration / frameCount
          : null;

      const averageFPS =
        averageFrameDuration > 0
          ? 1000 / averageFrameDuration
          : null;

      console.log(
        "========== CANVAS PERFORMANCE =========="
      );

      console.table({

        "Renderer": "Canvas",

        "Nodes": nodes.length,

        "Relationships": links.length,

        "Initial frame preparation (ms)":
          firstFrameTime?.toFixed(2) ?? "N/A",

        "Simulation duration (ms)":
          simulationDuration.toFixed(2),

        "Simulation duration (seconds)":
          (simulationDuration / 1000).toFixed(2),

        "Average FPS":
          averageFPS?.toFixed(2) ?? "N/A",

        "Average frame duration (ms)":
          averageFrameDuration?.toFixed(2) ?? "N/A",

        "Frame intervals measured":
          frameCount

      });

      console.log(
        "========================================"
      );

    });

    // ==========================================
    // 14. CLEANUP
    // ==========================================

    return () => {

      measuring = false;

      if (animationFrameId !== null) {

        cancelAnimationFrame(animationFrameId);

      }

      simulation.stop();

      canvasSelection.interrupt();

      canvasSelection.on(".zoom", null);
      canvasSelection.on(".drag", null);
      canvasSelection.on(".graph", null);

      zoomRef.current = null;
      redrawRef.current = null;

    };

  }, [network, onSelectCompany]);

  // ==========================================
  // 15. ZOOM CONTROLS
  // ==========================================

  function zoomIn() {

    if (!zoomRef.current) return;

    d3.select(canvasRef.current)
      .transition()
      .duration(200)
      .call(zoomRef.current.scaleBy, 1.3);

  }

  function zoomOut() {

    if (!zoomRef.current) return;

    d3.select(canvasRef.current)
      .transition()
      .duration(200)
      .call(zoomRef.current.scaleBy, 0.77);

  }

  function resetZoom() {

    if (!zoomRef.current) return;

    d3.select(canvasRef.current)
      .transition()
      .duration(250)
      .call(
        zoomRef.current.transform,
        d3.zoomIdentity
      );

  }

  // ==========================================
  // 16. GRAPH UI
  // ==========================================

  return (

    <div className="network-graph">

      <div className="graph-toolbar">

        <div className="graph-legend">

          {[
            ["selected", "Analyzed company"],
            ["supplier", "Direct supplier"],
            ["customer", "Direct customer"],
            ["both", "Supplier & customer"],
            ["indirect", "Indirect connection"]
          ].map(([role, label]) => (

            <div
              className="legend-item"
              key={role}
            >

              <span
                className="legend-dot"
                style={{
                  background: COLORS[role]
                }}
              />

              {label}

            </div>

          ))}

        </div>

        <div className="zoom-controls">

          <button onClick={zoomIn}>+</button>

          <button onClick={zoomOut}>−</button>

          <button onClick={resetZoom}>
            Reset
          </button>

        </div>

      </div>

      <p
        style={{
          color: "#14b8a6",
          fontSize: "12px",
          padding: "12px"
        }}
      >
        Canvas Renderer — Optimized for large networks
      </p>

      <canvas
        ref={canvasRef}
        style={{
          width: "100%",
          height: "500px",
          display: "block",
          cursor: "grab",
          touchAction: "none"
        }}
      />

      <p className="graph-instructions">

        Scroll to zoom · Drag to pan ·
        Zoom in to reveal labels and arrows ·
        Click nodes or relationships for details

      </p>

      {network.synthetic && (

        <p
          style={{
            color: "#fbbf24",
            textAlign: "center",
            fontSize: "12px",
            padding: "8px"
          }}
        >

          Performance results will appear in
          the browser console.

        </p>

      )}

      {selectedRelationship && (

        <div className="relationship-panel">

          <div className="relationship-heading">

            <h3>Relationship Details</h3>

            <button
              onClick={() =>
                setSelectedRelationship(null)
              }
            >
              Close
            </button>

          </div>

          <p>
            <strong>Supplier:</strong>{" "}
            {selectedRelationship.supplier}
          </p>

          <p>
            <strong>Customer:</strong>{" "}
            {selectedRelationship.customer}
          </p>

          <p>
            <strong>Relationship:</strong>{" "}
            {selectedRelationship.description ||
              "Description unavailable"}
          </p>

          {selectedRelationship.source && (

            <p>
              <strong>Source:</strong>{" "}
              {selectedRelationship.source}
            </p>

          )}

          {selectedRelationship.url && (

            <a
              href={selectedRelationship.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              View source
            </a>

          )}

        </div>

      )}

    </div>

  );

}

export default CanvasNetworkGraph;