export function generateTestNetwork(
  nodeCount = 1000,
  edgeCount = 2000
) {
  const nodes = [];
  const edges = [];
  const existingEdges = new Set();

  const sectors = [
    "Technology",
    "Manufacturing",
    "Energy",
    "Healthcare",
    "Automotive",
    "Logistics"
  ];

  // Generate synthetic companies
  for (let i = 0; i < nodeCount; i++) {
    nodes.push({
      id: `test_${i}`,
      name: `Test Company ${i}`,
      country: "Synthetic",
      sector: sectors[i % sectors.length]
    });
  }

  // Generate synthetic relationships
  function addEdge(source, target) {
    const key = `${source}-${target}`;

    if (source === target || existingEdges.has(key)) {
      return;
    }

    existingEdges.add(key);

    edges.push({
      source: `test_${source}`,
      target: `test_${target}`,
      what: "Synthetic test relationship",
      source_name: "Performance test"
    });
  }

  // Ensure all nodes are connected
  for (let i = 1; i < nodeCount; i++) {
    addEdge(Math.floor(Math.random() * i), i);
  }

  // Add additional relationships
  while (edges.length < edgeCount) {
    const source = Math.floor(Math.random() * nodeCount);
    const target = Math.floor(Math.random() * nodeCount);

    addEdge(source, target);
  }

  return {
    selected_company: "Test Company 0",
    depth: null,
    total_nodes: nodes.length,
    total_edges: edges.length,
    nodes,
    edges,
    synthetic: true
  };
}