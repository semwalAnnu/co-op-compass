import { addDays, subDays, subHours } from "date-fns";
import { POSITION_GAP, type Application, type Status, type StatusEvent, type WorkMode } from "@/shared/contract";
import { todayISO } from "@/lib/dates";

type SeedEntry = {
  company: string;
  role: string;
  location: string;
  workMode: WorkMode;
  url: string;
  salary?: string;
  notes?: string;
  deadlineIn?: number;
  path: [Status, number][];
};

const ENTRIES: SeedEntry[] = [
  {
    company: "Shopify",
    role: "Software Engineering Intern, Winter 2027",
    location: "Ottawa, ON",
    workMode: "REMOTE",
    url: "https://www.shopify.com/careers/software-engineering-intern",
    salary: "$38/hr",
    notes: "Referred by Priya (Checkout team). Life story + technical rounds.",
    path: [["SAVED", 52], ["APPLIED", 48], ["INTERVIEW", 31], ["OFFER", 9]],
  },
  {
    company: "Wealthsimple",
    role: "Backend Developer Co-op",
    location: "Toronto, ON",
    workMode: "HYBRID",
    url: "https://jobs.lever.co/wealthsimple/backend-developer-co-op",
    salary: "$35/hr",
    notes: "Ruby + Kotlin. Final round is a pairing session on Thursday.",
    path: [["SAVED", 40], ["APPLIED", 36], ["INTERVIEW", 14]],
  },
  {
    company: "RBC",
    role: "Data Engineering Co-op",
    location: "Toronto, ON",
    workMode: "HYBRID",
    url: "https://jobs.rbc.com/ca/en/job/data-engineering-co-op",
    path: [["SAVED", 45], ["APPLIED", 44], ["REJECTED", 20]],
  },
  {
    company: "Microsoft",
    role: "Software Engineer Intern",
    location: "Vancouver, BC",
    workMode: "ONSITE",
    url: "https://careers.microsoft.com/us/en/job/software-engineer-intern-vancouver",
    salary: "$9,200/mo",
    path: [["SAVED", 60], ["APPLIED", 58], ["INTERVIEW", 26], ["REJECTED", 11]],
  },
  {
    company: "Faire",
    role: "Full Stack Engineering Intern",
    location: "Waterloo, ON",
    workMode: "HYBRID",
    url: "https://boards.greenhouse.io/faire/jobs/full-stack-engineering-intern",
    path: [["SAVED", 21], ["APPLIED", 18]],
  },
  {
    company: "Clio",
    role: "Software Developer Co-op",
    location: "Vancouver, BC",
    workMode: "HYBRID",
    url: "https://jobs.lever.co/clio/software-developer-co-op",
    salary: "$32/hr",
    path: [["SAVED", 30], ["APPLIED", 27], ["INTERVIEW", 6]],
    notes: "Technical screen booked. Review React Query and SQL joins.",
  },
  {
    company: "Datadog",
    role: "Software Engineering Intern, Summer 2027",
    location: "New York, NY",
    workMode: "ONSITE",
    url: "https://careers.datadoghq.com/detail/software-engineering-intern-summer-2027",
    deadlineIn: 2,
    path: [["SAVED", 5]],
    notes: "Needs a cover letter. Mention the observability side project.",
  },
  {
    company: "Stripe",
    role: "Software Engineer Intern",
    location: "Toronto, ON",
    workMode: "HYBRID",
    url: "https://stripe.com/jobs/listing/software-engineer-intern-toronto",
    deadlineIn: 9,
    path: [["SAVED", 3]],
  },
  {
    company: "Hootsuite",
    role: "Frontend Developer Co-op",
    location: "Vancouver, BC",
    workMode: "REMOTE",
    url: "https://careers.hootsuite.com/job/frontend-developer-co-op",
    path: [["SAVED", 24], ["APPLIED", 22]],
  },
  {
    company: "Lightspeed",
    role: "QA Automation Co-op",
    location: "Montréal, QC",
    workMode: "HYBRID",
    url: "https://jobs.lever.co/lightspeedhq/qa-automation-co-op",
    path: [["SAVED", 33], ["APPLIED", 33], ["REJECTED", 4]],
  },
  {
    company: "KOHO",
    role: "Mobile Developer Co-op",
    location: "Toronto, ON",
    workMode: "REMOTE",
    url: "https://jobs.lever.co/koho/mobile-developer-co-op",
    deadlineIn: 1,
    path: [["SAVED", 8]],
    notes: "React Native. Portfolio link required.",
  },
  {
    company: "D2L",
    role: "Software Developer Co-op",
    location: "Kitchener, ON",
    workMode: "ONSITE",
    url: "https://www.d2l.com/careers/jobs/software-developer-co-op",
    path: [["SAVED", 15], ["APPLIED", 12]],
  },
  {
    company: "Arctic Wolf",
    role: "Security Engineering Co-op",
    location: "Waterloo, ON",
    workMode: "HYBRID",
    url: "https://arcticwolf.com/careers/security-engineering-co-op",
    path: [["SAVED", 28], ["APPLIED", 25], ["INTERVIEW", 10]],
  },
  {
    company: "Bloomberg",
    role: "Software Engineer Intern",
    location: "New York, NY",
    workMode: "ONSITE",
    url: "https://www.bloomberg.com/company/careers/software-engineer-intern",
    salary: "$55/hr",
    path: [["SAVED", 70], ["APPLIED", 66], ["INTERVIEW", 45], ["OFFER", 18]],
    notes: "Offer deadline in two weeks. Compare against Shopify.",
  },
  {
    company: "Ubisoft",
    role: "Gameplay Programmer Intern",
    location: "Montréal, QC",
    workMode: "ONSITE",
    url: "https://www.ubisoft.com/en-us/company/careers/gameplay-programmer-intern",
    deadlineIn: -2,
    path: [["SAVED", 19]],
  },
  {
    company: "Telus",
    role: "Cloud Engineering Co-op",
    location: "Vancouver, BC",
    workMode: "HYBRID",
    url: "https://careers.telus.com/job/cloud-engineering-co-op",
    path: [["SAVED", 12], ["APPLIED", 10]],
  },
  {
    company: "Figma",
    role: "Software Engineer Intern",
    location: "San Francisco, CA",
    workMode: "ONSITE",
    url: "https://boards.greenhouse.io/figma/jobs/software-engineer-intern",
    path: [["SAVED", 38], ["APPLIED", 37], ["REJECTED", 15]],
  },
  {
    company: "Uber",
    role: "Backend Engineering Intern",
    location: "Toronto, ON",
    workMode: "HYBRID",
    url: "https://www.uber.com/global/en/careers/list/backend-engineering-intern",
    path: [["SAVED", 9], ["APPLIED", 7]],
  },
  {
    company: "Electronic Arts",
    role: "Tools Engineer Co-op",
    location: "Burnaby, BC",
    workMode: "ONSITE",
    url: "https://jobs.ea.com/en_US/careers/JobDetail/tools-engineer-co-op",
    deadlineIn: 5,
    path: [["SAVED", 4]],
  },
  {
    company: "Ramp",
    role: "Software Engineer Intern, Platform",
    location: "New York, NY",
    workMode: "ONSITE",
    url: "https://jobs.ashbyhq.com/ramp/software-engineer-intern-platform",
    path: [["SAVED", 17], ["APPLIED", 16], ["INTERVIEW", 3]],
  },
  {
    company: "OpenText",
    role: "DevOps Co-op",
    location: "Waterloo, ON",
    workMode: "HYBRID",
    url: "https://careers.opentext.com/job/devops-co-op",
    path: [["SAVED", 6], ["APPLIED", 2]],
  },
  {
    company: "Instacart",
    role: "Software Engineer Intern",
    location: "Toronto, ON",
    workMode: "REMOTE",
    url: "https://instacart.careers/job/software-engineer-intern",
    deadlineIn: 12,
    path: [["SAVED", 2]],
  },
  {
    company: "Plaid",
    role: "Software Engineer Intern",
    location: "San Francisco, CA",
    workMode: "HYBRID",
    url: "https://plaid.com/careers/openings/software-engineer-intern",
    path: [["SAVED", 26], ["APPLIED", 23]],
  },
  {
    company: "Bank of Canada",
    role: "Data Science Co-op",
    location: "Ottawa, ON",
    workMode: "HYBRID",
    url: "https://www.bankofcanada.ca/careers/data-science-co-op",
    deadlineIn: 3,
    path: [["SAVED", 11]],
    notes: "Bilingual preferred. Transcript upload needed.",
  },
  {
    company: "Cloudflare",
    role: "Systems Engineer Intern",
    location: "Austin, TX",
    workMode: "HYBRID",
    url: "https://boards.greenhouse.io/cloudflare/jobs/systems-engineer-intern",
    path: [["SAVED", 35], ["APPLIED", 31]],
  },
];

export type DemoState = { applications: Application[]; events: StatusEvent[] };

export function buildSeed(now: Date = new Date()): DemoState {
  const applications: Application[] = [];
  const events: StatusEvent[] = [];
  const columnCounts: Partial<Record<Status, number>> = {};

  ENTRIES.forEach((entry, index) => {
    const id = `demo-${String(index + 1).padStart(2, "0")}`;
    const stamps = entry.path.map(([status, daysAgo], i) => ({
      status,
      at: subHours(subDays(now, daysAgo), 9 - (index % 5) - i).toISOString(),
    }));
    stamps.forEach((s, i) => {
      events.push({
        id: `${id}-e${i}`,
        applicationId: id,
        fromStatus: i === 0 ? null : stamps[i - 1].status,
        toStatus: s.status,
        at: s.at,
      });
    });
    const current = stamps[stamps.length - 1];
    const applied = stamps.find((s) => s.status === "APPLIED");
    const slot = (columnCounts[current.status] ?? 0) + 1;
    columnCounts[current.status] = slot;

    applications.push({
      id,
      company: entry.company,
      role: entry.role,
      url: entry.url,
      location: entry.location,
      workMode: entry.workMode,
      status: current.status,
      position: slot * POSITION_GAP,
      deadline: entry.deadlineIn === undefined ? null : todayISO(addDays(now, entry.deadlineIn)),
      appliedAt: applied ? applied.at : null,
      salary: entry.salary ?? null,
      notes: entry.notes ?? null,
      companyLogo: null,
      createdAt: stamps[0].at,
      updatedAt: current.at,
      statusChangedAt: current.at,
    });
  });

  return { applications, events };
}
