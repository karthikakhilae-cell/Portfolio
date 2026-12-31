import { PROJECTS } from "../constants-data";

export interface ScheduleRow {
  id: string;
  name: string;
  start: string;
  /** Missing finish = still in progress. */
  finish?: string;
  milestone?: boolean;
  detail?: string;
  to?: string;
}

export interface ScheduleBand {
  name: string;
  rows: ScheduleRow[];
}

// Dates follow the LinkedIn profile. NSH ended on 27 July 2026.
export const CAREER: ScheduleBand[] = [
  {
    name: "Work",
    rows: [
      {
        id: "alec",
        name: "Planning engineer, ALEC",
        start: "2026-08-13",
        detail:
          "Planning on a large data centre project in Abu Dhabi, end to end: procurement, installation, testing and commissioning, and handover.",
      },
      {
        id: "nsh",
        name: "Planning engineer, NSH",
        start: "2025-07-01",
        finish: "2026-07-27",
        detail:
          "Borouge 4 petrochemical expansion, Ruwais. Integrated master schedules in Primavera P6 across an AED 6 billion programme and more than 15,000 activities, with live Power BI reporting, change assessment and delay analysis.",
      },
      {
        id: "proaince",
        name: "Business manager, PROAINCE",
        start: "2024-10-01",
        finish: "2025-06-30",
        detail:
          "Kochi. Ran projects from idea to delivery and handled clients for a company bringing AI and automation into mechanical engineering.",
      },
      {
        id: "byjus-strategy",
        name: "Senior analyst, project strategy, BYJU'S",
        start: "2023-12-01",
        finish: "2024-09-30",
        detail:
          "Second promotion. Supervised associates and senior associates, set the reporting for leadership, and tracked KPIs with SQL, BI tools and BigQuery.",
      },
      {
        id: "byjus-senior",
        name: "Senior project analyst, BYJU'S",
        start: "2022-01-01",
        finish: "2023-11-30",
        detail:
          "Promoted after a year. Ran live dashboards and operational reporting, trained junior associates, and worked across the MIS, strategy and analytics teams.",
      },
      {
        id: "byjus",
        name: "Data analyst, BYJU'S",
        start: "2021-01-01",
        finish: "2021-12-31",
        detail: "Built the MIS reports and live dashboards used to follow daily operations, and audited the data behind them.",
      },
    ],
  },
  {
    name: "Open-source tools",
    rows: PROJECTS.filter((p) => p.released)
      .sort((a, b) => a.released!.localeCompare(b.released!))
      .map((p) => ({ id: p.id, name: p.title, start: p.released!, milestone: true, to: `/work/${p.id}` })),
  },
  {
    name: "Education and credentials",
    rows: [
      {
        id: "ibm",
        name: "IBM Data Science Certification",
        start: "2023-11-01",
        milestone: true,
        to: "/about",
      },
      {
        id: "mlcc",
        name: "Machine learning facilitator, Google",
        start: "2018-10-01",
        finish: "2019-12-31",
        detail: "Taught Google's machine learning crash course while still at university.",
      },
      {
        id: "btech",
        name: "B.Tech, mechanical engineering",
        start: "2017-08-01",
        finish: "2020-07-31",
        detail: "APJ Abdul Kalam Technological University, Kerala.",
      },
      {
        id: "diploma",
        name: "Diploma, mechanical engineering",
        start: "2015-08-01",
        finish: "2017-07-31",
        detail: "NSS, Pandalam, Kerala.",
      },
    ],
  },
];
