import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";

const COLORS = {
  selected: "#3b82f6",
  supplier: "#f59e0b",
  customer: "#14b8a6",
  both: "#a855f7",
  indirect: "#64748b"
};


function NetworkGraph({ network, onSelectCompany }) {

  const svgRef = useRef(null);
  const zoomRef = useRef(null);

  const [selectedRelationship, setSelectedRelationship] =
    useState(null);


  useEffect(() => {

    if (!network || !svgRef.current) return;


    // ==========================================
    // 1. PERFORMANCE MEASUREMENT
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


    if (network.synthetic) {

      animationFrameId =
        requestAnimationFrame(measureFrame);

    }


    // ==========================================
    // 2. INITIALIZE SVG
    // ==========================================

    setSelectedRelationship(null);

    const width = svgRef.current.clientWidth || 900;
    const height = 500;

    const svg = d3.select(svgRef.current);

    svg.selectAll("*").remove();

    svg.attr("viewBox", `0 0 ${width} ${height}`);


    // ==========================================
    // 3. PREPARE GRAPH DATA
    // ==========================================

    const nodes = network.nodes.map(node => ({
      ...node
    }));

    const links = network.edges.map(edge => ({
      ...edge,
      source: edge.source,
      target: edge.target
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


    function getRadius(node) {

      return node.id === selectedId ? 19 : 11;

    }


    // ==========================================
    // 4. DIRECTIONAL ARROWS
    // ==========================================

    svg.append("defs")

      .append("marker")

      .attr("id", "arrow")

      .attr("viewBox", "0 -5 10 10")

      .attr("refX", 10)

      .attr("refY", 0)

      .attr("markerWidth", 6)

      .attr("markerHeight", 6)

      .attr("orient", "auto")

      .append("path")

      .attr("d", "M0,-5L10,0L0,5")

      .attr("fill", "#94a3b8");


    const container = svg.append("g");


    // ==========================================
    // 5. ZOOM AND PAN
    // ==========================================

    const zoom = d3.zoom()

      .scaleExtent([0.15, 5])

      .on("zoom", event => {

        container.attr(
          "transform",
          event.transform
        );

      });


    zoomRef.current = zoom;

    svg.call(zoom);

    svg.call(
      zoom.transform,
      d3.zoomIdentity
    );


    // ==========================================
    // 6. FORCE SIMULATION
    // ==========================================

    const simulation = d3.forceSimulation(nodes)

      .force(
        "link",
        d3.forceLink(links)
          .id(d => d.id)
          .distance(120)
      )

      .force(
        "charge",
        d3.forceManyBody().strength(-300)
      )

      .force(
        "center",
        d3.forceCenter(width / 2, height / 2)
      )

      .force(
        "collision",
        d3.forceCollide(d => getRadius(d) + 20)
      );


    // ==========================================
    // 7. DRAW RELATIONSHIPS
    // ==========================================

    const link = container.append("g")

      .selectAll("line")

      .data(links)

      .join("line")

      .attr("stroke", "#64748b")

      .attr("stroke-opacity", 0.65)

      .attr("stroke-width", 1.5)

      .attr("marker-end", "url(#arrow)")

      .attr("cursor", "pointer");


    link.append("title")

      .text(d =>
        `${d.source.name} → ${d.target.name}\n` +
        `${d.what || "Supply chain relationship"}`
      );


    link.on("mouseenter", function () {

      d3.select(this)

        .attr("stroke", "#f8fafc")

        .attr("stroke-width", 4)

        .attr("stroke-opacity", 1);

    });


    link.on("mouseleave", function () {

      d3.select(this)

        .attr("stroke", "#64748b")

        .attr("stroke-width", 1.5)

        .attr("stroke-opacity", 0.65);

    });


    link.on("click", (event, d) => {

      event.stopPropagation();

      setSelectedRelationship({

        supplier: d.source.name,

        customer: d.target.name,

        description: d.what,

        source: d.source_name,

        url: d.url

      });

    });


    // ==========================================
    // 8. DRAW COMPANY NODES
    // ==========================================

    const node = container.append("g")

      .selectAll("g")

      .data(nodes)

      .join("g")

      .attr("cursor", "pointer")

      .call(

        d3.drag()

          .on("start", (event, d) => {

            if (!event.active) {

              simulation
                .alphaTarget(0.3)
                .restart();

            }

            d.fx = d.x;
            d.fy = d.y;

          })

          .on("drag", (event, d) => {

            d.fx = event.x;
            d.fy = event.y;

          })

          .on("end", (event, d) => {

            if (!event.active) {
              simulation.alphaTarget(0);
            }

            d.fx = null;
            d.fy = null;

          })

      );


    node.append("circle")

      .attr("r", getRadius)

      .attr("fill", d => COLORS[getRole(d)])

      .attr("stroke", "#e2e8f0")

      .attr("stroke-width", d =>
        d.id === selectedId ? 3 : 1.5
      );


    node.append("title")

      .text(d =>
        `${d.name}\n` +
        `Country: ${d.country || "Unknown"}\n` +
        `Sector: ${d.sector || "Unknown"}\n` +
        `Role: ${getRole(d)}`
      );


    node.append("text")

      .text(d => d.name)

      .attr("x", d => getRadius(d) + 5)

      .attr("y", 4)

      .attr("fill", "#e2e8f0")

      .attr("font-size", "11px")

      .attr("font-weight", d =>
        d.id === selectedId ? "bold" : "normal"
      )

      .attr("pointer-events", "none");


    // ==========================================
    // 9. NODE INTERACTION
    // ==========================================

    node.on("click", (event, d) => {

      event.stopPropagation();


      node.select("circle")

        .attr("stroke", "#e2e8f0")

        .attr("stroke-width", n =>
          n.id === selectedId ? 3 : 1.5
        );


      d3.select(event.currentTarget)

        .select("circle")

        .attr("stroke", "#ffffff")

        .attr("stroke-width", 4);


      setSelectedRelationship(null);


      onSelectCompany?.({

        ...d,

        role: getRole(d)

      });

    });


    // ==========================================
    // 10. UPDATE GRAPH POSITIONS
    // ==========================================

    simulation.on("tick", () => {

      link

        .attr("x1", d => d.source.x)

        .attr("y1", d => d.source.y)

        .attr("x2", d => {

          const dx = d.target.x - d.source.x;
          const dy = d.target.y - d.source.y;

          const distance =
            Math.hypot(dx, dy) || 1;

          return d.target.x -
            (dx / distance) *
            (getRadius(d.target) + 3);

        })

        .attr("y2", d => {

          const dx = d.target.x - d.source.x;
          const dy = d.target.y - d.source.y;

          const distance =
            Math.hypot(dx, dy) || 1;

          return d.target.y -
            (dy / distance) *
            (getRadius(d.target) + 3);

        });


      node.attr(

        "transform",

        d => `translate(${d.x},${d.y})`

      );


      // Measure first graph position update

      if (
        network.synthetic &&
        firstFrameTime === null
      ) {

        firstFrameTime =
          performance.now() - startTime;

      }

    });


    // ==========================================
    // 11. PERFORMANCE TEST RESULTS
    // ==========================================

    simulation.on("end", () => {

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
        "========== GRAPH PERFORMANCE =========="
      );


      console.table({

        "Nodes":
          network.nodes.length,

        "Relationships":
          network.edges.length,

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
        "======================================="
      );

    });


    // ==========================================
    // 12. CLEANUP
    // ==========================================

    return () => {

      measuring = false;


      if (animationFrameId !== null) {

        cancelAnimationFrame(animationFrameId);

      }


      simulation.stop();

      svg.interrupt();

      svg.on(".zoom", null);

      svg.selectAll("*").remove();

      zoomRef.current = null;

    };


  }, [network, onSelectCompany]);


  // ==========================================
  // 13. ZOOM CONTROLS
  // ==========================================

  function zoomIn() {

    if (!zoomRef.current) return;

    d3.select(svgRef.current)

      .transition()

      .duration(250)

      .call(
        zoomRef.current.scaleBy,
        1.3
      );

  }


  function zoomOut() {

    if (!zoomRef.current) return;

    d3.select(svgRef.current)

      .transition()

      .duration(250)

      .call(
        zoomRef.current.scaleBy,
        0.77
      );

  }


  function resetZoom() {

    if (!zoomRef.current) return;

    d3.select(svgRef.current)

      .transition()

      .duration(300)

      .call(
        zoomRef.current.transform,
        d3.zoomIdentity
      );

  }


  // ==========================================
  // 14. GRAPH UI
  // ==========================================

  return (

    <div className="network-graph">


      {/* GRAPH TOOLBAR */}

      <div className="graph-toolbar">


        {/* GRAPH LEGEND */}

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


        {/* ZOOM BUTTONS */}

        <div className="zoom-controls">

          <button onClick={zoomIn}>
            +
          </button>

          <button onClick={zoomOut}>
            −
          </button>

          <button onClick={resetZoom}>
            Reset
          </button>

        </div>

      </div>


      {/* GRAPH SVG */}

      <svg

        ref={svgRef}

        style={{
          width: "100%",
          height: "500px",
          display: "block"
        }}

      />


      {/* GRAPH INSTRUCTIONS */}

      <p className="graph-instructions">

        Scroll to zoom · Drag to pan ·
        Click a node or relationship to view details

      </p>


      {/* PERFORMANCE TEST INSTRUCTIONS */}

      {network.synthetic && (

        <p
          style={{
            textAlign: "center",
            color: "#fbbf24",
            fontSize: "12px",
            padding: "8px"
          }}
        >

          Performance testing mode —
          results will appear in the browser console
          when the simulation completes.

        </p>

      )}


      {/* RELATIONSHIP DETAILS */}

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


export default NetworkGraph;