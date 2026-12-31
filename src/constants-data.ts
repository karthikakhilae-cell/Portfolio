export type ProjectGroup = "controls" | "software" | "archive";

export interface Project {
  id: string;
  title: string;
  category: string;
  group: ProjectGroup;
  summary: string;
  description: string;
  year: string;
  tags: string[];
  /** GitHub repository, or the write-up when there is no public repo. */
  link: string;
  article?: string;
  /** Without one, the card draws its own cover. */
  image?: string;
  /** Date the work was published, for the career schedule. */
  released?: string;
}

export const PROJECTS: Project[] = [
  {
    id: "isometric-bom-extractor",
    title: "Isometric BOM Extractor",
    group: "controls",
    summary: "Reads the bill of materials off piping isometrics that have no text layer, then checks every code against the project catalogue.",
    description: "Piping isometrics often carry their bill of materials as vector graphics, so normal PDF extraction returns nothing. This tool runs OCR column by column, matches each item code against a code master, and writes one Excel file ready for material take-off. Anything uncertain is flagged for a person to check. It runs fully offline.",
    year: "2026",
    tags: [
      "Python",
      "Tesseract OCR",
      "Excel"
    ],
    link: "https://github.com/akhilkarthik/isometric-bom-extractor",
    article: "https://medium.com/@karthikakhil.in/how-i-taught-my-ai-to-read-isometrics-and-build-a-bom-00194c6221c7",
    released: "2026-06-04",
    category: "Project Controls"
  },
  {
    id: "p6-schedule-health-checker",
    title: "P6 Schedule Health Checker",
    group: "controls",
    summary: "Audits a Primavera P6 export against ten checks from the DCMA 14-point method and scores it out of 100.",
    description: "A command-line tool that parses a native .xer export, runs ten schedule quality checks and produces a PDF report. The version on this site does the same checks inside your browser.",
    year: "2026",
    tags: [
      "Python",
      "Primavera P6",
      "DCMA"
    ],
    link: "https://github.com/akhilkarthik/p6-schedule-health-checker",
    article: "https://medium.com/@karthikakhil.in/schedule-health-checker-turning-project-schedules-into-a-decision-making-tool-for-management-87fbba81dd17",
    released: "2026-06-01",
    category: "Project Controls"
  },
  {
    id: "p6-schedule-visualizer",
    title: "P6 Schedule Visualizer",
    group: "controls",
    summary: "Takes schedule data from an XER file, the P6 API or a P6 database and turns it into a Gantt, an S-curve and a Power BI export.",
    description: "Three connectors feed one normalised data model, so every chart keeps working when the source changes. Output is a Streamlit app with a Gantt chart, discipline progress and an S-curve, plus an Excel workbook ready for Power BI.",
    year: "2026",
    tags: [
      "Python",
      "Streamlit",
      "Power BI"
    ],
    link: "https://github.com/akhilkarthik/p6-schedule-visualizer",
    released: "2026-06-02",
    category: "Project Controls"
  },
  {
    id: "p6-schedule-ai-automation",
    title: "P6 Schedule AI Automation",
    group: "controls",
    summary: "Works out the facts from a P6 schedule, then has a language model write the progress narrative around them.",
    description: "The tool computes progress, float and logic issues first. The model only sees those verified figures, never the raw rows, so the commentary stays tied to real numbers. The PDF prints the metrics beside the narrative for checking.",
    year: "2026",
    tags: [
      "Python",
      "LLM",
      "Primavera P6"
    ],
    link: "https://github.com/akhilkarthik/P6-Schedule-AI-Automation",
    article: "https://medium.com/@karthikakhil.in/i-taught-primavera-p6-to-speak-human-2dbae767255f",
    released: "2026-06-03",
    category: "Project Controls"
  },
  {
    id: "evm-dashboard",
    title: "EVM Dashboard for an EPC programme",
    group: "controls",
    summary: "A Power BI report for earned value: S-curve, SPI, CPI and forecast cost at completion.",
    description: "Earned value reporting for a large EPC programme, built in Power BI. The write-up covers the data model and the measures.",
    year: "2026",
    tags: [
      "Power BI",
      "DAX",
      "EVM"
    ],
    link: "https://medium.com/@karthikakhil.in/building-an-evm-dashboard-for-a-usd-1-6-billion-epc-program-in-power-bi-aa0965e7c36d",
    category: "Project Controls"
  },
  {
    id: "minigpt",
    title: "MiniGPT",
    group: "software",
    summary: "A small GPT-style language model with every layer written from scratch in PyTorch.",
    description: "A decoder-only transformer built to understand how language models work: tokeniser, positional encoding, causal self-attention and text generation, with no pretrained weights and no API.",
    year: "2026",
    tags: [
      "Python",
      "PyTorch",
      "Transformers"
    ],
    link: "https://github.com/akhilkarthik/MiniGPT",
    released: "2026-06-08",
    category: "Machine Learning"
  },
  {
    id: "apex-f1-telemetry",
    title: "Apex — F1 Telemetry Reconstruction",
    category: "Data Visualization",
    description: "A real-time, 60 FPS interactive dashboard that reconstructs Formula 1 qualifying telemetry in 3D — fusing real OpenF1 data with a WebGL digital twin of the car and circuit. Performs signal conditioning and derives second-order kinematics (g-loading, path curvature), rendered as a synchronised multi-view surface: a Three.js digital twin on the racing line, a g–g friction circle, per-corner minimum-velocity analysis and time-aligned traces. Delivered as a Microsoft Fabric App with a Lakehouse → Semantic Model → Eventstream data tier.",
    image: "https://raw.githubusercontent.com/akhilkarthik/apex-f1-telemetry/main/docs/track.png",
    year: "2025",
    tags: [
      "React",
      "Three.js",
      "WebGL",
      "Microsoft Fabric",
      "OpenF1 API",
      "DAX"
    ],
    link: "https://github.com/akhilkarthik/apex-f1-telemetry",
    group: "software",
    summary: "Replays a real qualifying lap at Monza in 3D, with speed, braking and g-force in sync.",
    released: "2026-06-15"
  },
  {
    id: "laura-telegram-agent",
    title: "Laura — AI Agent",
    category: "AI Automations",
    summary: "An AI chief-of-staff that writes, schedules, and remembers — running free, 24/7.",
    description: "A conversational AI agent that works as a fully-featured personal assistant: writes and schedules LinkedIn posts, drafts emails, saves Notion notes, and generates visual analytics dashboards. Powered by Groq LLaMA 3.3 70B with persistent cross-session memory via GitHub API. Hosted 24/7 for free on GitHub Actions.",
    image: "https://images.unsplash.com/photo-1677442135703-1787eea5ce01?q=80&w=1200&auto=format&fit=crop",
    year: "2025",
    tags: [
      "Python",
      "LLaMA 3.3 70B",
      "Groq",
      "AI Agent",
      "GitHub Actions",
      "LinkedIn API"
    ],
    link: "https://github.com/akhilkarthik/laura-ai-agent",
    group: "software",
    released: "2026-06-06"
  },
  {
    id: "fabric-lakehouse",
    title: "Enterprise Fabric Data Lakehouse",
    category: "Microsoft Fabric",
    summary: "An end-to-end Microsoft Fabric lakehouse powering real-time operational analytics.",
    description: "Designed and deployed an end-to-end operational analytics platform in Microsoft Fabric using Synapse Spark pipelines, Lakehouse Delta tables, and DirectLake Power BI semantic models.",
    image: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?q=80&w=1200&auto=format&fit=crop",
    year: "2025",
    tags: [
      "Microsoft Fabric",
      "Synapse Spark",
      "DirectLake",
      "Power BI"
    ],
    link: "https://github.com/akhilkarthik/Enterprise-Fabric-Data-Lakehouse",
    group: "archive"
  },
  {
    id: "db-optimization",
    title: "Database Architecture & Query Optimization",
    category: "Database Engineering",
    summary: "Re-architected indexes and partitions to cut transaction times by 65%.",
    description: "Optimized a high-throughput enterprise database schema, writing advanced query partitions and indexes to improve transaction response times by 65%.",
    image: "https://images.unsplash.com/photo-1544383835-bda2bc66a55d?q=80&w=1200&auto=format&fit=crop",
    year: "2024",
    tags: [
      "SQL Server",
      "Database Tuning",
      "ETL/ELT",
      "Data Architectures"
    ],
    link: "https://github.com/akhilkarthik/Enterprise-Database-Optimization",
    group: "archive"
  },
  {
    id: "spotify-analysis",
    title: "Spotify Power BI Analysis",
    category: "Data Analytics",
    summary: "A glass-morphic Power BI deep-dive into listening habits and trends.",
    description: "Advanced Power BI analysis covering enriched datasets with Python, Glass morphism background, and DENEB visuals.",
    image: "https://images.unsplash.com/photo-1614680376593-902f74cf0d41?q=80&w=1200&auto=format&fit=crop",
    year: "2024",
    tags: [
      "Power BI",
      "Python",
      "DENEB"
    ],
    link: "https://github.com/akhilkarthik/Adavanced-Power-bi-project",
    group: "archive"
  },
  {
    id: "grocery-analytics",
    title: "Grocery-store Data Analysis",
    category: "Data Analytics",
    summary: "A sales analytics and forecasting dashboard built for sharper retail decisions.",
    description: "Sophisticated Sales Analytics Dashboard for strategic decision-making through intricate data analysis and forecasting.",
    image: "https://images.unsplash.com/photo-1542838132-92c53300491e?q=80&w=1200&auto=format&fit=crop",
    year: "2023",
    tags: [
      "Power BI",
      "Forecasting",
      "SQL"
    ],
    link: "https://github.com/akhilkarthik/Power-bi-Grocery-store-Data-Analysis",
    group: "archive"
  },
  {
    id: "spacex-landing",
    title: "SpaceX Falcon-9 Landing Prediction",
    category: "Machine Learning",
    summary: "An ML model predicting whether a Falcon 9 first stage will stick the landing.",
    description: "Predictive model to determine successful Falcon 9 first-stage landings, leveraging historical launch data.",
    image: "https://images.unsplash.com/photo-1517976487492-5750f3195933?q=80&w=1200&auto=format&fit=crop",
    year: "2023",
    tags: [
      "Python",
      "Machine Learning",
      "Data Science"
    ],
    link: "https://github.com/akhilkarthik/SpaceX-Falcon-9-first-stage-Landing-Prediction",
    group: "archive"
  },
  {
    id: "survey-analysis",
    title: "Professional Survey Analysis",
    category: "Data Analytics",
    summary: "Survey data decoded into trends across geography and job satisfaction.",
    description: "Deep dive into survey data, unraveling trends in geographical distributions and job satisfaction levels.",
    image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=1200&auto=format&fit=crop",
    year: "2022",
    tags: [
      "Power BI",
      "Data Visualization",
      "Insights"
    ],
    link: "https://github.com/akhilkarthik/Professional-survey-Analysis-using-Power-bi",
    group: "archive"
  },
  {
    id: "housing-cleaning",
    title: "Housing Data Cleaning (SQL)",
    category: "Data Analytics",
    summary: "Raw housing data scrubbed into analysis-ready shape with pure SQL.",
    description: "Comprehensive data cleaning process in SQL Server to transform raw housing data into a usable format for analysis.",
    image: "https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=1200&auto=format&fit=crop",
    year: "2022",
    tags: [
      "SQL",
      "Data Cleaning",
      "Database"
    ],
    link: "https://github.com/akhilkarthik/Housing-Data_cleaning_Sql",
    group: "archive"
  },
  {
    id: "chicago-analysis",
    title: "Chicago Data Analysis",
    category: "Data Analytics",
    summary: "A SQL + Python tour of Chicago's schools, crime, and socioeconomics.",
    description: "Integrating SQL and Python to analyze socioeconomic indicators, public schools, and crime data in Chicago.",
    image: "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?q=80&w=1200&auto=format&fit=crop",
    year: "2021",
    tags: [
      "SQL",
      "Python",
      "Data Analysis"
    ],
    link: "https://github.com/akhilkarthik/Chicago-data-analysis-with-sql-and-Python",
    group: "archive"
  },
  {
    id: "bitcoin-chart",
    title: "Real-time Bitcoin Candlestick",
    category: "Data Analytics",
    summary: "Live Bitcoin candlesticks streaming straight from market APIs.",
    description: "Python-based real-time visualization of Bitcoin price movements using candlestick charts and live API data.",
    image: "https://images.unsplash.com/photo-1518546305927-5a555bb7020d?q=80&w=1200&auto=format&fit=crop",
    year: "2021",
    tags: [
      "Python",
      "API",
      "Visualization"
    ],
    link: "https://github.com/akhilkarthik/Realtime-Bitcoin-Candlestick-chart_python",
    group: "archive"
  },
  {
    id: "face-detection",
    title: "Face Detection System",
    category: "Machine Learning",
    summary: "Real-time face detection powered by Python and OpenCV.",
    description: "Computer vision project implementing real-time face detection using Python and OpenCV libraries.",
    image: "https://home.dartmouth.edu/sites/home/files/styles/16_9_lg/public/2023-11/AI_face_recognition_technology.jpg?h=0a8b6f8b&itok=n7x7WDVk",
    year: "2021",
    tags: [
      "Python",
      "OpenCV",
      "Computer Vision"
    ],
    link: "https://github.com/akhilkarthik/Face-detection",
    group: "archive"
  },
  {
    id: "satellite-tracking",
    title: "Satellite Tracking System",
    category: "Machine Learning",
    summary: "Tracks satellites in real time using orbital-mechanics math.",
    description: "Real-time satellite position tracking and visualization using Python and orbital mechanics libraries.",
    image: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?q=80&w=1200&auto=format&fit=crop",
    year: "2020",
    tags: [
      "Python",
      "SpaceTech",
      "Data Science"
    ],
    link: "https://github.com/akhilkarthik/Satellite_tracking",
    group: "archive"
  },
  {
    id: "pizza-database",
    title: "Pizza Delivery Database",
    category: "Data Analytics",
    summary: "A tuned SQL backend that keeps pizza orders flowing smoothly.",
    description: "Designing and implementing a robust SQL database for a pizza delivery service, optimizing order management.",
    image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=1200&auto=format&fit=crop",
    year: "2020",
    tags: [
      "SQL",
      "Database Design",
      "Optimization"
    ],
    link: "https://github.com/akhilkarthik/Sql_Pizza_delivery_database",
    group: "archive"
  },
  {
    id: "sql-intermediate",
    title: "SQL Intermediate Projects",
    category: "Data Analytics",
    summary: "A drill-set of intermediate SQL — joins, subqueries, and transforms.",
    description: "A collection of intermediate SQL scripts covering complex joins, subqueries, and data manipulation techniques.",
    image: "https://www.ed2go.com/common/images/1/17136.jpg",
    year: "2021",
    tags: [
      "SQL",
      "Data Manipulation",
      "Database"
    ],
    link: "https://github.com/akhilkarthik/Sql_intermediate",
    group: "archive"
  },
  {
    id: "tableau-viz",
    title: "Tableau Visualization Project",
    category: "Data Analytics",
    summary: "Interactive Tableau dashboards that surface the story in the data.",
    description: "Interactive Tableau dashboards visualizing complex datasets to uncover hidden patterns and business insights.",
    image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=1115&auto=format&fit=crop",
    year: "2022",
    tags: [
      "Tableau",
      "Data Visualization",
      "Dashboard"
    ],
    link: "https://github.com/akhilkarthik/Tableau-Visualization-Project",
    group: "archive"
  },
  {
    id: "covid-sql",
    title: "SQL Covid Project",
    category: "Data Analytics",
    summary: "Global COVID-19 trends traced through infections, deaths, and vaccines in SQL.",
    description: "Analyzing global COVID-19 data using SQL to track infection rates, deaths, and vaccination progress across regions.",
    image: "https://storage.googleapis.com/kaggle-datasets-images/3159770/5470717/7dbbf5e7331eb39d4309a8f8c778d63d/dataset-cover.jpg?t=2023-04-20-19-26-35",
    year: "2021",
    tags: [
      "SQL",
      "Data Analysis",
      "Healthcare"
    ],
    link: "https://github.com/akhilkarthik/Sql_Covid_Project",
    group: "archive"
  },
  {
    id: "python-data-suite",
    title: "Python Data Analysis Suite",
    category: "Data Analytics",
    summary: "A Pandas + NumPy toolkit for fast analysis and visualization.",
    description: "Comprehensive toolkit for data manipulation, statistical analysis, and visualization using Pandas and NumPy.",
    image: "https://i.redd.it/rxezjyf4ojx41.png",
    year: "2021",
    tags: [
      "Python",
      "Pandas",
      "NumPy"
    ],
    link: "https://github.com/akhilkarthik/Data-Analysis-using-python",
    group: "archive"
  }
];
