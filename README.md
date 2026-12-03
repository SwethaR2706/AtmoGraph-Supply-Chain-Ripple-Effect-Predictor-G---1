# AtmoGraph

### Supply Chain Ripple Effect Predictor

AtmoGraph is a graph-based supply chain intelligence platform designed to analyze business dependencies, identify disruption-related events, and investigate potential downstream impacts across interconnected companies.

The platform integrates graph databases, Natural Language Processing (NLP), interactive network visualization, and scalable graph rendering. Its future development incorporates Graph Neural Networks (GNNs) for predictive disruption propagation analysis.

## Overview

Modern supply chains consist of complex networks of suppliers, manufacturers, distributors, and customers. Disruptions affecting one organization can propagate across multiple levels of these networks.

AtmoGraph aims to provide a unified platform for understanding these dependencies, identifying potential exposure to disruptions, and supporting proactive supply chain risk assessment.

## Features

### Graph-Based Supply Chain Analysis

- Graph database containing 382 companies and 583 documented business relationships.
- Multi-level supplier and customer network exploration.
- Directed graph traversal for downstream exposure analysis.
- Company and relationship metadata with source references.

### NLP-Based Disruption Detection

- Automated news collection using Google News RSS.
- Named Entity Recognition using spaCy.
- Rule-based disruption classification.
- Company alias matching and relevance filtering.
- Integration of news-derived disruption associations into Neo4j.

### Interactive Network Visualization

- Force-directed graph visualization using D3.js.
- Multi-level network exploration.
- Color-coded supplier and customer relationships.
- Interactive zooming, panning, and node dragging.
- Company and relationship detail inspection.
- Company-specific disruption news display.

### Scalable Graph Rendering

- Adaptive SVG and Canvas rendering.
- Optimized force simulation.
- Dynamic node labels and directional arrows.
- Viewport-based node rendering.
- Synthetic graph performance benchmarking.

## System Architecture

```mermaid
flowchart TD
    A[Supply Chain Dataset] --> C[Data Ingestion]
    B[Google News RSS] --> D[NLP Processing]
    C --> E[Neo4j Graph Database]
    D --> E
    E --> F[FastAPI Backend]
    F --> G[React Dashboard]
    G --> H[Adaptive Graph Renderer]
    H --> I[D3.js SVG]
    H --> J[D3.js Canvas]
```

## Technology Stack

| Layer | Technologies |
|---|---|
| Programming Language | Python, JavaScript |
| Backend | FastAPI |
| Graph Database | Neo4j AuraDB |
| Query Language | Cypher |
| Data Processing | Pandas |
| Natural Language Processing | spaCy, Regular Expressions |
| News Collection | Google News RSS, Feedparser |
| Frontend | React, Vite |
| Visualization | D3.js, SVG, HTML Canvas |
| Planned Machine Learning | PyTorch, PyTorch Geometric |
| Planned Real-Time Communication | WebSockets |

## Dataset

The supply chain graph is constructed using the Sectivia dataset.

- [Company Dataset](https://sectivia.com/dataset/sectivia-companies.csv)
- [Relationship Dataset](https://sectivia.com/dataset/sectivia-relations.csv)

| Dataset Metric | Count |
|---|---:|
| Companies | 382 |
| Relationships | 583 |
| Unique Suppliers | 241 |
| Unique Customers | 247 |
| Duplicate Company IDs | 0 |
| Missing Relationship References | 0 |
| Self-Referencing Relationships | 0 |

Dataset files are excluded from the repository pending verification of redistribution permissions.

## Graph Database Schema

```text
(Company)-[:SUPPLIES]->(Company)

(Company)-[:MENTIONS]->(DisruptionEvent)
```

Company nodes store organizational information, including company name, ticker, country, sector, and segment.

Supply relationships preserve dependency descriptions and source references.

Disruption event nodes store news headlines, publication dates, disruption categories, evidence text, and verification status.

## NLP Pipeline

```mermaid
flowchart TD
    A[News Collection] --> B[Headline and Summary Processing]
    B --> C[Named Entity Recognition]
    C --> D[Company Alias Matching]
    D --> E[Disruption Keyword Detection]
    E --> F[Relevance Filtering]
    F --> G[Neo4j Integration]
```

### NLP Processing Results

| Metric | Count |
|---|---:|
| News Articles Collected | 360 |
| Articles Containing Organizations | 262 |
| Articles with Disruption Indicators | 287 |
| Articles Matching Known Companies | 9 |
| Candidate Relevant Articles | 8 |
| News Records Stored in Neo4j | 7 |

News-derived associations are marked as requiring manual verification. The current pipeline processes headlines and RSS summaries rather than complete article content.

## Performance Evaluation

The visualization system was evaluated using synthetic networks containing up to 5,000 nodes and 10,000 relationships.

### Average Frame Rate

| Nodes | Relationships | Baseline SVG | Optimized Canvas |
|---:|---:|---:|---:|
| 500 | 1,000 | 29.30 FPS | 59.59 FPS |
| 1,000 | 2,000 | 17.50 FPS | 59.98 FPS |
| 2,000 | 4,000 | 8.66 FPS | 54.21 FPS |
| 5,000 | 10,000 | 2.98 FPS | 23.43 FPS |

### Simulation Duration

| Nodes | Baseline SVG | Optimized Canvas |
|---:|---:|---:|
| 500 | 10.32 s | 2.52 s |
| 1,000 | 17.26 s | 2.51 s |
| 2,000 | 34.86 s | 2.79 s |
| 5,000 | 101.21 s | 6.46 s |

### Key Results

- Successfully rendered synthetic networks containing 5,000 nodes and 10,000 relationships.
- Achieved a 93.62% reduction in simulation duration at the largest tested network size.
- Achieved a 7.86-fold improvement in estimated average frame rate.

The reported improvements reflect combined Canvas rendering and force simulation optimization. Measurements were collected from single benchmark runs using randomly generated synthetic networks. Frame rate is estimated using browser animation callback intervals.

## Project Structure

```text
AtmoGraph/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── routes/
│   │   │   └── services/
│   │   ├── database/
│   │   ├── ingestion/
│   │   ├── nlp/
│   │   └── main.py
│   ├── data/
│   │   ├── raw/
│   │   └── processed/
│   ├── models/
│   ├── inspect_dataset.py
│   ├── validate_dataset.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── NetworkGraph.jsx
│   │   │   ├── CanvasNetworkGraph.jsx
│   │   │   └── AdaptiveNetworkGraph.jsx
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── App.css
│   └── package.json
├── .gitignore
└── README.md
```

Data directories are created locally during setup and processing.

## Installation and Setup

### Prerequisites

- Python 3.11
- Node.js and npm
- Neo4j AuraDB account or compatible Neo4j database
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/SwethaR2706/AtmoGraph-Supply-Chain-Ripple-Effect-Predictor-G---1.git
cd AtmoGraph
```

### 2. Backend Setup

```powershell
cd backend

python -m venv atmo

.\atmo\Scripts\Activate.ps1

pip install -r requirements.txt

python -m spacy download en_core_web_sm
```

### 3. Environment Configuration

Create a `.env` file inside the backend directory using `.env.example` as a reference.

```env
NEO4J_URI=your_neo4j_uri
NEO4J_USERNAME=neo4j
NEO4J_PASSWORD=your_password
```

Verify the database connection:

```powershell
python -m app.database.neo4j_connection
```

### 4. Dataset Preparation

Download the company and relationship datasets from the links provided in the Dataset section.

Place both CSV files inside:

```text
backend/data/raw/
```

Validate and load the dataset:

```powershell
python validate_dataset.py

python -m app.ingestion.load_graph
```

### 5. NLP Pipeline

Collect and process disruption-related news:

```powershell
python -m app.nlp.fetch_news

python -m app.nlp.process_news

python -m app.nlp.validate_matches

python -m app.nlp.validate_relevance

python -m app.ingestion.load_disruption_events
```

### 6. Start the Backend

```powershell
uvicorn app.main:app --reload
```

Backend URL:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### 7. Frontend Setup

Open a separate terminal from the project root:

```powershell
cd frontend

npm install

npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Backend health check |
| GET | `/api/v1/companies/` | Retrieve company records |
| GET | `/api/v1/companies/search` | Search for companies |
| GET | `/api/v1/network/{company_name}` | Retrieve company network |
| GET | `/api/v1/disruptions/impact` | Analyze potential downstream exposure |
| GET | `/api/v1/disruptions/events` | Retrieve disruption news records |

## Development Roadmap

### Week 1 — Graph Database Foundations

- [x] Supply chain dataset collection
- [x] Dataset inspection and validation
- [x] Neo4j database configuration
- [x] Company and relationship ingestion
- [x] Multi-hop graph traversal
- [x] Backend API foundations

### Week 2 — NLP and Interactive Visualization

- [x] News collection pipeline
- [x] Named Entity Recognition
- [x] Disruption classification
- [x] Company matching and relevance filtering
- [x] News integration with Neo4j
- [x] React dashboard development
- [x] Interactive D3.js visualization
- [x] Synthetic network benchmarking
- [x] Adaptive SVG and Canvas optimization
- [x] Functional regression testing

### Upcoming Development

- [ ] Graph feature engineering
- [ ] Graph Neural Network implementation
- [ ] Disruption propagation prediction
- [ ] Downstream risk and delay estimation
- [ ] Predictive model training and evaluation
- [ ] Real-time monitoring
- [ ] WebSocket integration

## Current Limitations

- Supply chain coverage is limited to the available dataset.
- News-derived disruption associations require manual verification.
- Multiple news articles may describe the same underlying disruption.
- Graph connectivity indicates potential exposure rather than confirmed disruption propagation.
- Large-scale performance testing uses synthetic networks.
- Predictive machine learning and continuous real-time monitoring are planned for subsequent development phases.

## Project Status

**Mid-project implementation completed — Weeks 1 and 2.**

The current version provides an end-to-end foundation for supply chain graph analysis, disruption-related news extraction, and interactive network visualization. Predictive modeling will be introduced in the subsequent development phase.

## Acknowledgements

- Sectivia — Supply chain dataset
- Neo4j — Graph database platform
- spaCy — Natural Language Processing
- D3.js — Interactive data visualization
- FastAPI — Backend framework
- React — Frontend framework

---

**AtmoGraph — Understanding supply chain dependencies and anticipating disruption ripple effects.**