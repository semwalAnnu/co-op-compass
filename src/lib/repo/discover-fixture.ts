import { subHours } from "date-fns";
import type { Job, JobLevel, JobSource, Term, WorkMode } from "@/shared/contract";
import { upcomingTerms } from "@/shared/matching";

// Sample postings for the demo. Every company here is made up and every link points at example.com.

type Place = { location: string; country: "CA" | "US"; workMode: WorkMode };

const PLACES: Record<string, Place> = {
  tor: { location: "Toronto, ON", country: "CA", workMode: "HYBRID" },
  wat: { location: "Waterloo, ON", country: "CA", workMode: "ONSITE" },
  kit: { location: "Kitchener, ON", country: "CA", workMode: "HYBRID" },
  ott: { location: "Ottawa, ON", country: "CA", workMode: "HYBRID" },
  mtl: { location: "Montréal, QC", country: "CA", workMode: "ONSITE" },
  van: { location: "Vancouver, BC", country: "CA", workMode: "HYBRID" },
  cal: { location: "Calgary, AB", country: "CA", workMode: "ONSITE" },
  hal: { location: "Halifax, NS", country: "CA", workMode: "HYBRID" },
  remCA: { location: "Remote, Canada", country: "CA", workMode: "REMOTE" },
  sf: { location: "San Francisco, CA", country: "US", workMode: "ONSITE" },
  nyc: { location: "New York, NY", country: "US", workMode: "HYBRID" },
  sea: { location: "Seattle, WA", country: "US", workMode: "HYBRID" },
  aus: { location: "Austin, TX", country: "US", workMode: "ONSITE" },
  bos: { location: "Boston, MA", country: "US", workMode: "HYBRID" },
  chi: { location: "Chicago, IL", country: "US", workMode: "ONSITE" },
  remUS: { location: "Remote, US", country: "US", workMode: "REMOTE" },
};

type Entry = {
  company: string;
  title: string;
  level: JobLevel;
  place: keyof typeof PLACES;
  // index into upcomingTerms(); null means the posting doesn't name a term
  term: number | null;
  tags: string[];
  hoursAgo: number;
  source?: JobSource;
};

const ENTRIES: Entry[] = [
  { company: "Maplewave Systems", title: "Software Developer Co-op", level: "COOP", place: "tor", term: 0, tags: ["TypeScript", "React", "Node.js", "PostgreSQL", "AWS"], hoursAgo: 3 },
  { company: "Maplewave Systems", title: "Backend Engineering Intern", level: "INTERNSHIP", place: "remCA", term: 1, tags: ["Go", "PostgreSQL", "Docker", "Kubernetes", "gRPC"], hoursAgo: 30 },
  { company: "Quillstone", title: "Frontend Developer Co-op", level: "COOP", place: "wat", term: 0, tags: ["React", "TypeScript", "CSS", "Accessibility", "Unit Testing"], hoursAgo: 5 },
  { company: "Quillstone", title: "Software Engineer, New Grad", level: "NEW_GRAD", place: "tor", term: null, tags: ["TypeScript", "Node.js", "GraphQL", "PostgreSQL", "System Design"], hoursAgo: 52 },
  { company: "Ferrous Robotics", title: "Embedded Software Co-op", level: "COOP", place: "kit", term: 0, tags: ["C++", "Embedded Systems", "Linux", "Python", "ROS"], hoursAgo: 9 },
  { company: "Ferrous Robotics", title: "Robotics Software Intern", level: "INTERNSHIP", place: "bos", term: 1, tags: ["C++", "ROS", "Python", "Computer Vision", "Linux"], hoursAgo: 75 },
  { company: "Tidepool Analytics", title: "Data Engineering Intern", level: "INTERNSHIP", place: "van", term: 1, tags: ["Python", "SQL", "Airflow", "Spark", "dbt"], hoursAgo: 14 },
  { company: "Tidepool Analytics", title: "Data Science Co-op", level: "COOP", place: "remCA", term: 0, tags: ["Python", "Pandas", "scikit-learn", "Statistics", "SQL"], hoursAgo: 40 },
  { company: "Harbourline Financial", title: "Software Developer Co-op, Payments", level: "COOP", place: "tor", term: 0, tags: ["Java", "Spring", "Kafka", "SQL", "Microservices"], hoursAgo: 20 },
  { company: "Harbourline Financial", title: "Quantitative Developer Intern", level: "INTERNSHIP", place: "nyc", term: 2, tags: ["Python", "C++", "Statistics", "NumPy", "Pandas"], hoursAgo: 110 },
  { company: "Harbourline Financial", title: "Technology Analyst, New Grad", level: "NEW_GRAD", place: "tor", term: null, tags: ["SQL", "Excel", "Python", "Data Analysis", "Agile"], hoursAgo: 160 },
  { company: "Pinegrove Games", title: "Gameplay Programmer Co-op", level: "COOP", place: "mtl", term: 0, tags: ["C++", "C#", "OOP", "Data Structures", "Git"], hoursAgo: 8 },
  { company: "Pinegrove Games", title: "Tools Engineer Intern", level: "INTERNSHIP", place: "mtl", term: 1, tags: ["C#", ".NET", "Python", "Git", "Unit Testing"], hoursAgo: 96 },
  { company: "Kestrel Shield", title: "Security Engineering Co-op", level: "COOP", place: "ott", term: 0, tags: ["Security", "Python", "Linux", "Networking", "Bash"], hoursAgo: 26 },
  { company: "Kestrel Shield", title: "Detection Engineer Intern", level: "INTERNSHIP", place: "remUS", term: 2, tags: ["Python", "Security", "Elasticsearch", "AWS", "SQL"], hoursAgo: 130 },
  { company: "Glacierline Data", title: "Cloud Infrastructure Co-op", level: "COOP", place: "cal", term: 1, tags: ["AWS", "Terraform", "Kubernetes", "Docker", "CI/CD"], hoursAgo: 18 },
  { company: "Glacierline Data", title: "Site Reliability Engineer, New Grad", level: "NEW_GRAD", place: "sea", term: null, tags: ["Linux", "Kubernetes", "Go", "Terraform", "Networking"], hoursAgo: 200 },
  { company: "Prairiewind Energy", title: "Software Developer Intern", level: "INTERNSHIP", place: "cal", term: 1, tags: ["C#", ".NET", "SQL", "Azure", "REST APIs"], hoursAgo: 44 },
  { company: "Prairiewind Energy", title: "Data Analyst Co-op", level: "COOP", place: "cal", term: 0, tags: ["SQL", "Power BI", "Excel", "Python", "Data Analysis"], hoursAgo: 66 },
  { company: "Saltbox Studio", title: "Product Design Intern", level: "INTERNSHIP", place: "hal", term: 1, tags: ["Figma", "UX Design", "Accessibility", "HTML", "CSS"], hoursAgo: 36 },
  { company: "Saltbox Studio", title: "Web Developer Co-op", level: "COOP", place: "hal", term: 0, tags: ["JavaScript", "React", "CSS", "Next.js", "Vercel"], hoursAgo: 12 },
  { company: "Ledgerleaf", title: "Full Stack Engineering Intern", level: "INTERNSHIP", place: "tor", term: 1, tags: ["TypeScript", "React", "Node.js", "PostgreSQL", "GraphQL"], hoursAgo: 4 },
  { company: "Ledgerleaf", title: "Accounting Co-op", level: "COOP", place: "tor", term: 0, tags: ["Accounting", "Excel", "Financial Modeling"], hoursAgo: 80 },
  { company: "Lakeshore Transit Labs", title: "Mobile Developer Co-op", level: "COOP", place: "tor", term: 0, tags: ["Kotlin", "Android", "Swift", "iOS", "REST APIs"], hoursAgo: 22 },
  { company: "Lakeshore Transit Labs", title: "Mapping Software Intern", level: "INTERNSHIP", place: "chi", term: 2, tags: ["Python", "PostgreSQL", "Data Structures", "AWS"], hoursAgo: 140 },
  { company: "Paperkite", title: "Software Engineering Intern", level: "INTERNSHIP", place: "sf", term: 2, tags: ["TypeScript", "React", "Node.js", "Redis", "AWS"], hoursAgo: 7 },
  { company: "Paperkite", title: "Software Engineer, New Grad", level: "NEW_GRAD", place: "sf", term: null, tags: ["TypeScript", "React", "PostgreSQL", "System Design", "AWS"], hoursAgo: 90 },
  { company: "Riverstone Mutual", title: "IT Co-op Student", level: "COOP", place: "kit", term: 0, tags: ["SQL", "Excel", "Agile", "Salesforce"], hoursAgo: 60 },
  { company: "Riverstone Mutual", title: "Business Intelligence Intern", level: "INTERNSHIP", place: "wat", term: 1, tags: ["SQL", "Tableau", "Python", "Statistics"], hoursAgo: 100 },
  { company: "Summitgrid", title: "Firmware Engineering Co-op", level: "COOP", place: "ott", term: 1, tags: ["C", "Embedded Systems", "PCB", "Python", "Linux"], hoursAgo: 33 },
  { company: "Summitgrid", title: "Hardware Engineering Intern", level: "INTERNSHIP", place: "aus", term: 2, tags: ["Verilog", "FPGA", "PCB", "MATLAB"], hoursAgo: 150 },
  { company: "Bluejay Commerce", title: "Software Developer Co-op", level: "COOP", place: "remCA", term: 0, tags: ["Ruby", "Rails", "React", "MySQL", "Redis"], hoursAgo: 2 },
  { company: "Bluejay Commerce", title: "Machine Learning Intern", level: "INTERNSHIP", place: "remUS", term: 2, tags: ["Python", "PyTorch", "Machine Learning", "SQL", "Spark"], hoursAgo: 48 },
  { company: "Bluejay Commerce", title: "Frontend Engineer, New Grad", level: "NEW_GRAD", place: "remCA", term: null, tags: ["React", "TypeScript", "CSS", "Accessibility", "Redux"], hoursAgo: 170 },
  { company: "Atlas Telemetry", title: "Software Engineering Co-op", level: "COOP", place: "wat", term: 0, tags: ["Rust", "Go", "Linux", "Kafka", "Docker"], hoursAgo: 16 },
  { company: "Atlas Telemetry", title: "Platform Engineering Intern", level: "INTERNSHIP", place: "sea", term: 2, tags: ["Go", "Kubernetes", "Terraform", "GCP", "CI/CD"], hoursAgo: 120 },
  { company: "Willowbrook Learning", title: "Full Stack Developer Co-op", level: "COOP", place: "van", term: 0, tags: ["Python", "Django", "React", "PostgreSQL", "Docker"], hoursAgo: 28 },
  { company: "Willowbrook Learning", title: "QA Automation Intern", level: "INTERNSHIP", place: "van", term: 1, tags: ["End-to-End Testing", "Unit Testing", "JavaScript", "CI/CD", "Agile"], hoursAgo: 58 },
  { company: "Northstar Biolabs", title: "Bioinformatics Co-op", level: "COOP", place: "mtl", term: 1, tags: ["Python", "R", "Statistics", "Linux", "Pandas"], hoursAgo: 70 },
  { company: "Northstar Biolabs", title: "Data Science Intern", level: "INTERNSHIP", place: "bos", term: 2, tags: ["Python", "Machine Learning", "Deep Learning", "SQL", "Jupyter"], hoursAgo: 85 },
  { company: "Cobalt Harbor", title: "Software Engineering Intern", level: "INTERNSHIP", place: "nyc", term: 2, tags: ["Java", "Kotlin", "AWS", "DynamoDB", "Microservices"], hoursAgo: 10 },
  { company: "Cobalt Harbor", title: "Software Engineer I, New Grad", level: "NEW_GRAD", place: "nyc", term: null, tags: ["Java", "Spring", "AWS", "SQL", "System Design"], hoursAgo: 220 },
  { company: "Fernway Health", title: "Software Developer Co-op", level: "COOP", place: "ott", term: 0, tags: ["C#", ".NET", "Azure", "SQL", "React"], hoursAgo: 38 },
  { company: "Fernway Health", title: "Data Engineering Intern", level: "INTERNSHIP", place: "tor", term: 1, tags: ["Python", "Snowflake", "dbt", "Airflow", "SQL"], hoursAgo: 62 },
  { company: "Ironbark Cloud", title: "Systems Engineering Intern", level: "INTERNSHIP", place: "aus", term: 2, tags: ["Rust", "C++", "Linux", "Networking", "System Design"], hoursAgo: 6 },
  { company: "Ironbark Cloud", title: "DevOps Co-op", level: "COOP", place: "van", term: 0, tags: ["Docker", "Kubernetes", "CI/CD", "Bash", "AWS"], hoursAgo: 50 },
  { company: "Ironbark Cloud", title: "Solutions Engineer, New Grad", level: "NEW_GRAD", place: "remUS", term: null, tags: ["Python", "AWS", "REST APIs", "Networking", "Serverless"], hoursAgo: 190 },
  { company: "Duskfield Media", title: "iOS Developer Intern", level: "INTERNSHIP", place: "remCA", term: 1, tags: ["Swift", "SwiftUI", "iOS", "Git"], hoursAgo: 24 },
  { company: "Duskfield Media", title: "Marketing Analytics Co-op", level: "COOP", place: "tor", term: 0, tags: ["Marketing", "SQL", "Excel", "Data Analysis", "Tableau"], hoursAgo: 115 },
  { company: "Halcyon Byte", title: "Software Developer Co-op", level: "COOP", place: "wat", term: 1, tags: ["Java", "Python", "AWS", "Docker", "REST APIs"], hoursAgo: 15 },
  { company: "Halcyon Byte", title: "Machine Learning Engineer Co-op", level: "COOP", place: "tor", term: 0, tags: ["Python", "PyTorch", "NLP", "Docker", "Machine Learning"], hoursAgo: 19 },
  { company: "Halcyon Byte", title: "Software Engineer, New Grad", level: "NEW_GRAD", place: "wat", term: null, tags: ["Java", "TypeScript", "React", "AWS", "Microservices"], hoursAgo: 260 },
  { company: "Brindle Logistics", title: "Software Engineering Co-op", level: "COOP", place: "remCA", term: 0, tags: ["Python", "FastAPI", "PostgreSQL", "Docker", "React"], hoursAgo: 11 },
  { company: "Brindle Logistics", title: "Operations Research Intern", level: "INTERNSHIP", place: "chi", term: 2, tags: ["Python", "Statistics", "SQL", "MATLAB"], hoursAgo: 175 },
  { company: "Orchard Lane Software", title: "Junior Developer Co-op", level: "COOP", place: "hal", term: 1, tags: ["PHP", "Laravel", "MySQL", "JavaScript", "Vue"], hoursAgo: 95 },
  { company: "Orchard Lane Software", title: "Web Engineering Intern", level: "INTERNSHIP", place: "remUS", term: 2, tags: ["Vue", "TypeScript", "Node.js", "Tailwind CSS"], hoursAgo: 135 },
  { company: "Silverfin Robotics", title: "Computer Vision Intern", level: "INTERNSHIP", place: "sf", term: 2, tags: ["Python", "Computer Vision", "PyTorch", "C++", "Linux"], hoursAgo: 42 },
  { company: "Silverfin Robotics", title: "Controls Software Co-op", level: "COOP", place: "wat", term: 1, tags: ["C++", "ROS", "MATLAB", "Embedded Systems"], hoursAgo: 205 },
  { company: "Thistle Cloudworks", title: "Software Engineer in Test Intern", level: "INTERNSHIP", place: "ott", term: 1, tags: ["Java", "Unit Testing", "End-to-End Testing", "CI/CD", "Git"], hoursAgo: 55 },
  { company: "Thistle Cloudworks", title: "Associate Software Engineer, New Grad", level: "NEW_GRAD", place: "ott", term: null, tags: ["Go", "PostgreSQL", "Kubernetes", "gRPC", "Linux"], hoursAgo: 240 },
  { company: "Copperline Games", title: "Graphics Programming Intern", level: "INTERNSHIP", place: "van", term: 2, tags: ["C++", "OOP", "Data Structures", "Git"], hoursAgo: 82 },
  { company: "Copperline Games", title: "Live Ops Data Co-op", level: "COOP", place: "van", term: 0, tags: ["SQL", "Python", "BigQuery", "Tableau"], hoursAgo: 145 },
];

const SOURCES: JobSource[] = ["GREENHOUSE", "LEVER", "ASHBY"];

function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-");
}

export const DEMO_REFRESH_HOURS_AGO = 3;

export function buildJobFixture(now: Date = new Date()): Job[] {
  const terms: Term[] = upcomingTerms(now, 4);
  return ENTRIES.map((entry, index) => {
    const place = PLACES[entry.place];
    const companySlug = slugify(entry.company);
    const source = entry.source ?? SOURCES[index % SOURCES.length];
    const externalId = String(4100 + index * 7);
    const postedAt = subHours(now, entry.hoursAgo).toISOString();
    return {
      id: `${source}:${companySlug}:${externalId}`,
      source,
      companySlug,
      company: entry.company,
      title: entry.title,
      url: `https://example.com/careers/${companySlug}/${externalId}-${slugify(entry.title)}`,
      location: place.location,
      country: place.country,
      workMode: place.workMode,
      level: entry.level,
      term: entry.term === null ? null : terms[entry.term],
      tags: entry.tags,
      postedAt,
      firstSeenAt: postedAt,
      lastSeenAt: subHours(now, DEMO_REFRESH_HOURS_AGO).toISOString(),
    };
  });
}
