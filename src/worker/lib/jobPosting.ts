// Helpers for pulling job details out of Microlink's response, which is loosely typed.

type Json = Record<string, unknown>;

export interface JobDetails {
  company: string | null;
  role: string | null;
  location: string | null;
  companyLogo: string | null;
}

const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);

const text = (v: unknown): string | null => {
  if (typeof v !== 'string') return null;
  const trimmed = v.trim();
  return trimmed ? trimmed : null;
};

const httpUrl = (v: unknown): string | null => {
  const candidate = text(v);
  if (!candidate) return null;
  try {
    const { protocol } = new URL(candidate);
    return protocol === 'http:' || protocol === 'https:' ? candidate : null;
  } catch {
    return null;
  }
};

const urlOf = (v: unknown): string | null => httpUrl(v) ?? (isObject(v) ? httpUrl(v.url) : null);

function nodes(value: unknown): Json[] {
  if (typeof value === 'string') {
    try {
      return nodes(JSON.parse(value));
    } catch {
      return [];
    }
  }
  if (Array.isArray(value)) return value.flatMap(nodes);
  if (!isObject(value)) return [];
  return [value, ...nodes(value['@graph'])];
}

function isJobPosting(node: Json) {
  const type = node['@type'];
  return Array.isArray(type) ? type.includes('JobPosting') : type === 'JobPosting';
}

function locationOf(jobLocation: unknown): string | null {
  const first = Array.isArray(jobLocation) ? jobLocation[0] : jobLocation;
  if (!isObject(first)) return text(first);
  const address = first.address;
  if (!isObject(address)) return text(address);
  const parts = [text(address.addressLocality), text(address.addressRegion)].filter(Boolean);
  return parts.length ? parts.join(', ') : text(address.addressCountry);
}

export function fromJsonLd(jsonld: unknown): JobDetails | null {
  const posting = nodes(jsonld).find(isJobPosting);
  if (!posting) return null;
  const org = posting.hiringOrganization;
  return {
    role: text(posting.title),
    company: isObject(org) ? text(org.name) : text(org),
    location: locationOf(posting.jobLocation),
    companyLogo: isObject(org) ? urlOf(org.logo) : null,
  };
}

const HOST_NOISE = new Set(['www', 'jobs', 'careers', 'boards', 'apply', 'job-boards']);

export function companyFromUrl(url: string): string | null {
  try {
    const label = new URL(url).hostname.split('.').find((part) => !HOST_NOISE.has(part));
    return label ? label.charAt(0).toUpperCase() + label.slice(1) : null;
  } catch {
    return null;
  }
}

export function fromMicrolink(url: string, data: unknown): JobDetails {
  const meta = isObject(data) ? data : {};
  const metaLogo = urlOf(meta.logo);
  const fallback: JobDetails = {
    role: text(meta.title),
    company: text(meta.publisher) ?? text(meta.author) ?? companyFromUrl(url),
    location: null,
    companyLogo: metaLogo,
  };

  const posting = fromJsonLd(meta.jsonld);
  if (!posting) return fallback;
  return {
    role: posting.role ?? fallback.role,
    company: posting.company ?? fallback.company,
    location: posting.location,
    companyLogo: posting.companyLogo ?? metaLogo,
  };
}
