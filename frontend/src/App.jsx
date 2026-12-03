import { useState } from "react";

import {
  getCompanyNetwork,
  getDisruptionEvents
} from "./services/api";

import NetworkGraph from "./components/AdaptiveNetworkGraph";

import { generateTestNetwork } from "./utils/generateTestNetwork";

import "./App.css";


function App() {

  // ==========================================
  // 1. COMPANY NETWORK STATES
  // ==========================================

  const [company, setCompany] = useState("Nvidia");
  const [depth, setDepth] = useState(1);

  const [network, setNetwork] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [selectedCompany, setSelectedCompany] =
    useState(null);

  const [analyzedCompany, setAnalyzedCompany] =
    useState("");


  // ==========================================
  // 2. DISRUPTION EVENT STATES
  // ==========================================

  const [events, setEvents] = useState([]);

  const [eventsLoading, setEventsLoading] =
    useState(false);

  const [eventsError, setEventsError] =
    useState("");

  const [hasAnalyzed, setHasAnalyzed] =
    useState(false);


  // ==========================================
  // 3. PERFORMANCE TEST STATES
  // ==========================================

  const [performanceMode, setPerformanceMode] =
    useState(false);

  const [performanceResult, setPerformanceResult] =
    useState(null);


  // ==========================================
  // 4. FORMAT DISRUPTION CATEGORY
  // ==========================================

  function formatCategory(categories) {

    if (!categories || categories.length === 0) {
      return "Uncategorized";
    }

    return categories
      .map(category => category.replaceAll("_", " "))
      .join(", ");

  }


  // ==========================================
  // 5. FORMAT DATE
  // ==========================================

  function formatDate(dateString) {

    if (!dateString) {
      return "Date unavailable";
    }

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
      return dateString;
    }

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });

  }


  // ==========================================
  // 6. FORMAT ASSOCIATION STATUS
  // ==========================================

  function formatAssociation(status) {

    const labels = {
      inferred_company_disruption:
        "Inferred company disruption",

      industry_context:
        "Industry context",

      ambiguous_entity:
        "Ambiguous entity",

      inferred:
        "Inferred"
    };

    return labels[status] || status || "Unknown";

  }


  // ==========================================
  // 7. ANALYZE COMPANY NETWORK
  // ==========================================

  async function analyzeNetwork() {

    if (loading) return;

    const requestedCompany = company.trim();

    if (!requestedCompany) {

      setError("Please enter a company name.");

      return;

    }

    setLoading(true);
    setEventsLoading(true);

    setError("");
    setEventsError("");

    setNetwork(null);
    setEvents([]);
    setSelectedCompany(null);
    setHasAnalyzed(false);

    setPerformanceMode(false);
    setPerformanceResult(null);

    setAnalyzedCompany(requestedCompany);

    try {

      // Fetch company network

      const networkData = await getCompanyNetwork(
        requestedCompany,
        depth
      );

      setNetwork(networkData);

      setHasAnalyzed(true);

      // Fetch disruption events separately

      try {

        const eventData = await getDisruptionEvents();

        const filteredEvents = eventData.filter(
          event =>
            event.company?.name?.trim().toLowerCase() ===
            requestedCompany.toLowerCase()
        );

        setEvents(filteredEvents);

      } catch (eventError) {

        setEventsError(eventError.message);

      }

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);
      setEventsLoading(false);

    }

  }


  // ==========================================
  // 8. RUN PERFORMANCE TEST
  // ==========================================

  function runPerformanceTest(nodeCount) {

    if (loading) return;

    setError("");
    setEventsError("");

    setEvents([]);
    setHasAnalyzed(false);

    setSelectedCompany(null);

    setPerformanceMode(true);

    const startTime = performance.now();

    const testNetwork = generateTestNetwork(
      nodeCount,
      nodeCount * 2
    );

    const endTime = performance.now();

    const generationTime = (
      endTime - startTime
    ).toFixed(2);

    setNetwork(testNetwork);

    setPerformanceResult({

      nodes: testNetwork.total_nodes,

      edges: testNetwork.total_edges,

      generationTime: generationTime

    });

    console.log("===== PERFORMANCE TEST =====");

    console.log(
      "Nodes:",
      testNetwork.total_nodes
    );

    console.log(
      "Edges:",
      testNetwork.total_edges
    );

    console.log(
      "Data generation time:",
      generationTime,
      "ms"
    );

    console.log("============================");

  }


  // ==========================================
  // 9. CLEAR PERFORMANCE TEST
  // ==========================================

  function clearPerformanceTest() {

    setNetwork(null);

    setSelectedCompany(null);

    setPerformanceMode(false);

    setPerformanceResult(null);

    setEvents([]);

    setHasAnalyzed(false);

    setAnalyzedCompany("");

    setError("");

    setEventsError("");

  }


  // ==========================================
  // 10. MAIN UI
  // ==========================================

  return (

    <div className="app">

      {/* HEADER */}

      <header className="header">

        <div>

          <h1>AtmoGraph</h1>

          <p>
            Supply Chain Ripple Effect Predictor
          </p>

        </div>

        <span className="status">

          {loading
            ? "● Connecting to API"
            : error
              ? "● Check API"
              : hasAnalyzed
                ? "● API Connected"
                : "● Ready"}

        </span>

      </header>


      <main>

        {/* COMPANY SEARCH CONTROLS */}

        <section className="controls">

          <div>

            <label>Company</label>

            <input
              value={company}
              onChange={e => setCompany(e.target.value)}
              onKeyDown={e => {

                if (e.key === "Enter") {
                  analyzeNetwork();
                }

              }}
              placeholder="Enter company name"
            />

          </div>


          <div>

            <label>Network Depth</label>

            <select
              value={depth}
              onChange={e =>
                setDepth(Number(e.target.value))
              }
            >

              <option value={1}>1 Level</option>

              <option value={2}>2 Levels</option>

              <option value={3}>3 Levels</option>

            </select>

          </div>


          <button
            onClick={analyzeNetwork}
            disabled={loading}
          >

            {loading
              ? "Analyzing..."
              : "Analyze Network"}

          </button>

        </section>


        {/* PERFORMANCE TEST CONTROLS */}

        <section className="controls">

          <div>

            <h3>Graph Performance Testing</h3>

            <p
              style={{
                color: "#94a3b8",
                fontSize: "13px",
                marginTop: "6px"
              }}
            >

              Synthetic data for rendering tests only.

            </p>

          </div>


          <button
            onClick={() => runPerformanceTest(500)}
            disabled={loading}
          >
            Test 500 Nodes
          </button>


          <button
            onClick={() => runPerformanceTest(1000)}
            disabled={loading}
          >
            Test 1,000 Nodes
          </button>


          <button
            onClick={() => runPerformanceTest(2000)}
            disabled={loading}
          >
            Test 2,000 Nodes
          </button>


          <button
            onClick={() => runPerformanceTest(5000)}
            disabled={loading}
          >
            Test 5,000 Nodes
          </button>


          {performanceMode && (

            <button onClick={clearPerformanceTest}>

              Clear Test

            </button>

          )}

        </section>


        {/* ERROR MESSAGE */}

        {error && (

          <p className="error">

            {error}

          </p>

        )}


        {/* PERFORMANCE TEST WARNING */}

        {performanceMode && (

          <div
            style={{
              background: "#422006",
              border: "1px solid #92400e",
              color: "#fcd34d",
              padding: "14px 18px",
              borderRadius: "8px",
              margin: "20px 0",
              fontSize: "14px"
            }}
          >

            <strong>Performance Test Mode</strong>

            <p style={{ marginTop: "6px" }}>

              The displayed companies and relationships
              are synthetic and do not represent real
              supply chain information.

            </p>

          </div>

        )}


        {/* NETWORK STATISTICS */}

        {network && (

          <section className="stats">

            <div className="stat-card">

              <h2>{network.total_nodes}</h2>

              <p>

                {performanceMode
                  ? "Synthetic Nodes"
                  : "Companies"}

              </p>

            </div>


            <div className="stat-card">

              <h2>{network.total_edges}</h2>

              <p>

                {performanceMode
                  ? "Synthetic Relationships"
                  : "Relationships"}

              </p>

            </div>


            <div className="stat-card">

              <h2>

                {performanceMode
                  ? "N/A"
                  : network.depth}

              </h2>

              <p>Network Depth</p>

            </div>

          </section>

        )}


        {/* PERFORMANCE TEST RESULTS */}

        {performanceMode && performanceResult && (

          <section className="stats">

            <div className="stat-card">

              <h2>{performanceResult.nodes}</h2>

              <p>Test Nodes</p>

            </div>


            <div className="stat-card">

              <h2>{performanceResult.edges}</h2>

              <p>Test Relationships</p>

            </div>


            <div className="stat-card">

              <h2>

                {performanceResult.generationTime} ms

              </h2>

              <p>Data Generation Time</p>

            </div>

          </section>

        )}


        {/* DISRUPTION EVENTS */}

        {!performanceMode && (

          <section className="events-section">

            <div className="graph-heading">

              <h2>Supply Chain Disruptions</h2>

              <p>

                News-derived disruption associations
                for the analyzed company

              </p>

            </div>


            {!hasAnalyzed && !loading && (

              <p>

                Analyze a company to view its related
                disruption events.

              </p>

            )}


            {eventsLoading && (

              <p>Loading disruption events...</p>

            )}


            {eventsError && (

              <p className="error">

                {eventsError}

              </p>

            )}


            {hasAnalyzed &&
              !eventsLoading &&
              !eventsError &&
              events.length === 0 && (

                <p>

                  No disruption events found for{" "}
                  {analyzedCompany}.

                </p>

              )}


            {hasAnalyzed &&
              !eventsLoading &&
              !eventsError &&
              events.length > 0 && (

                <div className="events-grid">

                  {events.map(event => (

                    <article
                      className="event-card"
                      key={
                        `${event.event_id}-${event.company?.id}`
                      }
                    >

                      <div className="event-top">

                        <span className="event-category">

                          {formatCategory(
                            event.categories
                          )}

                        </span>


                        <span className="event-status historical">

                          Needs verification

                        </span>

                      </div>


                      <h3>

                        {event.company?.name ||
                          "Unknown company"}

                      </h3>


                      <p className="event-title">

                        {event.title}

                      </p>


                      <p className="event-meta">

                        <strong>Source:</strong>{" "}

                        {event.source || "Unknown"}

                      </p>


                      <p className="event-meta">

                        <strong>Published:</strong>{" "}

                        {formatDate(
                          event.published_at
                        )}

                      </p>


                      <p className="event-meta">

                        <strong>Association:</strong>{" "}

                        {formatAssociation(
                          event.association_status
                        )}

                      </p>


                      {event.url && (

                        <a
                          href={event.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >

                          Read article ↗

                        </a>

                      )}

                    </article>

                  ))}

                </div>

              )}

          </section>

        )}


        {/* SUPPLY CHAIN NETWORK GRAPH */}

        <section className="graph-container">

          <div className="graph-heading">

            <h2>

              {performanceMode
                ? "Performance Test Network"
                : "Supply Chain Network"}

            </h2>

            <p>

              {performanceMode
                ? "Large-scale synthetic graph rendering"
                : "Interactive company relationship visualization"}

            </p>

          </div>


          <div className="graph-placeholder">

            {network ? (

              <NetworkGraph
                network={network}
                onSelectCompany={setSelectedCompany}
              />

            ) : (

              <>

                <h2>Network Visualization</h2>

                <p>

                  Your supply chain graph will appear here.

                </p>

              </>

            )}

          </div>


          {/* SELECTED COMPANY DETAILS */}

          {selectedCompany && (

            <div className="stat-card">

              <h3>

                {selectedCompany.name}

              </h3>


              <p>

                Country:{" "}

                {selectedCompany.country ||
                  "Unknown"}

              </p>


              <p>

                Sector:{" "}

                {selectedCompany.sector ||
                  "Unknown"}

              </p>


              {selectedCompany.role && (

                <p>

                  Role:{" "}

                  {selectedCompany.role}

                </p>

              )}


              {performanceMode && (

                <p style={{ color: "#fbbf24" }}>

                  Synthetic test company

                </p>

              )}

            </div>

          )}

        </section>

      </main>

    </div>

  );

}


export default App;