import {
  Database,
  BarChart3,
  Code2,
  Cpu
} from "lucide-react";
import React from "react";

export { PROJECTS } from "./constants-data";

export const SKILLS = [
  { name: "Microsoft Fabric & BI", icon: <BarChart3 className="w-4 h-4" />, items: ["Microsoft Fabric Lakehouse", "Synapse Analytics", "Power BI DirectLake", "DAX / DENEB Visuals", "Data Factory Pipelines"] },
  { name: "Data Science & AI", icon: <Cpu className="w-4 h-4" />, items: ["Python", "Predictive ML Modeling", "AI Automations", "LangChain & LLMs", "Advanced ETL / ELT"] },
  { name: "Database Engineering", icon: <Database className="w-4 h-4" />, items: ["SQL Server Optimization", "Database Architecture", "PostgreSQL", "Query Tuning & Indexing", "Data Partitioning"] }
];

export const SOCIAL_LINKS = {
  github: "https://github.com/akhilkarthik",
  linkedin: "https://www.linkedin.com/in/akhilkarthikk/",
  instagram: "https://instagram.com/akhilkarthik.de",
  medium: "https://medium.com/@karthikakhil.in",
  email: "mailto:karthikakhil.in@gmail.com",
  cv: "https://drive.google.com/file/d/1AoxKOL9A18WQzuU3m-YUtwb9QxRyRLqh/view"
};

export const PROFILE_PIC = "https://lh3.googleusercontent.com/d/1tk7ppgl-vYdJsRNaWQ2_F3-qCXcbWItI";
