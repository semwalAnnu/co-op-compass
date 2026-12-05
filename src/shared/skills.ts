// Canonical skill name -> lowercase aliases. Plain "C", "R" and "Go" are left out
// on purpose: as bare words they match far too much ordinary English.
export const SKILLS: Record<string, string[]> = {
  // Languages
  Python: ["python"],
  Java: ["java"],
  JavaScript: ["javascript", "js", "es6", "ecmascript"],
  TypeScript: ["typescript", "ts"],
  "C++": ["c++", "cpp"],
  "C#": ["c#", "csharp"],
  C: ["c programming", "ansi c", "embedded c", "c/c++"],
  Go: ["golang"],
  Rust: ["rust"],
  Kotlin: ["kotlin"],
  Swift: ["swift"],
  "Objective-C": ["objective-c", "objective c"],
  Ruby: ["ruby"],
  PHP: ["php"],
  Scala: ["scala"],
  R: ["r programming", "rstudio", "tidyverse"],
  MATLAB: ["matlab"],
  SQL: ["sql"],
  Bash: ["bash", "shell scripting", "shell script"],
  Dart: ["dart"],
  Elixir: ["elixir"],
  Haskell: ["haskell"],
  Julia: ["julia"],
  Verilog: ["verilog", "systemverilog"],
  VHDL: ["vhdl"],
  Assembly: ["assembly", "x86 assembly", "arm assembly"],
  Solidity: ["solidity"],
  // Frontend
  React: ["react", "react.js", "reactjs"],
  "React Native": ["react native"],
  "Next.js": ["next.js", "nextjs"],
  Vue: ["vue", "vue.js", "vuejs"],
  Angular: ["angular", "angularjs"],
  Svelte: ["svelte", "sveltekit"],
  HTML: ["html", "html5"],
  CSS: ["css", "css3", "sass", "scss"],
  "Tailwind CSS": ["tailwind", "tailwindcss"],
  Redux: ["redux"],
  GraphQL: ["graphql", "apollo"],
  Flutter: ["flutter"],
  SwiftUI: ["swiftui"],
  "Jetpack Compose": ["jetpack compose"],
  Android: ["android"],
  iOS: ["ios"],
  // Backend
  "Node.js": ["node.js", "nodejs", "node"],
  Express: ["express", "express.js"],
  Django: ["django"],
  Flask: ["flask"],
  FastAPI: ["fastapi"],
  Spring: ["spring", "spring boot", "springboot"],
  Rails: ["rails", "ruby on rails"],
  ".NET": [".net", "dotnet", "asp.net"],
  Laravel: ["laravel"],
  gRPC: ["grpc"],
  "REST APIs": ["rest", "restful", "rest api", "rest apis"],
  Microservices: ["microservices", "microservice"],
  Kafka: ["kafka"],
  RabbitMQ: ["rabbitmq"],
  // Data stores
  PostgreSQL: ["postgresql", "postgres"],
  MySQL: ["mysql"],
  SQLite: ["sqlite"],
  MongoDB: ["mongodb", "mongo"],
  Redis: ["redis"],
  DynamoDB: ["dynamodb"],
  Cassandra: ["cassandra"],
  Elasticsearch: ["elasticsearch", "opensearch"],
  Snowflake: ["snowflake"],
  BigQuery: ["bigquery"],
  // Cloud & infra
  AWS: ["aws", "amazon web services", "ec2", "s3", "lambda"],
  GCP: ["gcp", "google cloud"],
  Azure: ["azure"],
  Docker: ["docker", "containers"],
  Kubernetes: ["kubernetes", "k8s"],
  Terraform: ["terraform"],
  Linux: ["linux", "unix"],
  "CI/CD": ["ci/cd", "continuous integration", "github actions", "jenkins", "gitlab ci"],
  Git: ["git", "github", "gitlab"],
  Cloudflare: ["cloudflare", "cloudflare workers"],
  Vercel: ["vercel"],
  Serverless: ["serverless"],
  Networking: ["networking", "tcp/ip", "tcp", "dns"],
  // Data & ML
  Pandas: ["pandas"],
  NumPy: ["numpy"],
  "scikit-learn": ["scikit-learn", "sklearn"],
  PyTorch: ["pytorch"],
  TensorFlow: ["tensorflow", "keras"],
  "Machine Learning": ["machine learning", "ml"],
  "Deep Learning": ["deep learning", "neural networks", "neural network"],
  NLP: ["nlp", "natural language processing"],
  "Computer Vision": ["computer vision", "opencv"],
  "Data Analysis": ["data analysis", "data analytics", "analytics"],
  Statistics: ["statistics", "statistical"],
  Spark: ["spark", "pyspark", "apache spark"],
  Airflow: ["airflow"],
  dbt: ["dbt"],
  ETL: ["etl", "data pipelines", "data pipeline"],
  Tableau: ["tableau"],
  "Power BI": ["power bi", "powerbi"],
  Excel: ["excel", "spreadsheets"],
  Jupyter: ["jupyter"],
  // Practices & testing
  "Unit Testing": ["unit testing", "unit tests", "jest", "vitest", "pytest", "junit"],
  "End-to-End Testing": ["cypress", "playwright", "selenium", "end-to-end testing", "e2e"],
  Agile: ["agile", "scrum", "kanban"],
  "System Design": ["system design", "distributed systems"],
  "Data Structures": ["data structures", "algorithms"],
  OOP: ["object-oriented", "object oriented", "oop"],
  Security: ["security", "cybersecurity", "appsec", "owasp"],
  Accessibility: ["accessibility", "wcag", "a11y"],
  // Hardware & embedded
  "Embedded Systems": ["embedded systems", "embedded", "firmware", "microcontrollers", "rtos"],
  FPGA: ["fpga"],
  PCB: ["pcb", "altium", "kicad"],
  ROS: ["ros", "robot operating system"],
  // Design & product
  Figma: ["figma"],
  "UX Design": ["ux", "user experience", "ui/ux", "user research"],
  "Product Management": ["product management", "roadmap", "product roadmap"],
  // Business & finance
  Accounting: ["accounting", "bookkeeping", "gaap", "ifrs"],
  "Financial Modeling": ["financial modeling", "financial modelling", "dcf"],
  Marketing: ["marketing", "seo", "content marketing"],
  Salesforce: ["salesforce"],
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
}

const MATCHERS: Array<{ name: string; pattern: RegExp }> = Object.entries(SKILLS).map(([name, aliases]) => ({
  name,
  pattern: new RegExp(
    `(?<![a-z0-9+#.])(?:${aliases.map(escapeRegex).join("|")})(?![a-z0-9+#]|\\.[a-z0-9])`,
    "i",
  ),
}));

const CANONICAL = new Map<string, string>(
  Object.entries(SKILLS).flatMap(([name, aliases]) => [
    [name.toLowerCase(), name] as const,
    ...aliases.map((alias) => [alias, name] as const),
  ]),
);

export function extractSkills(text: string): string[] {
  if (!text) return [];
  const found: string[] = [];
  for (const { name, pattern } of MATCHERS) {
    if (pattern.test(text)) found.push(name);
  }
  return found;
}

// Maps whatever a user typed ("reactjs", "Postgres") to the canonical name, or keeps it as typed.
export function normalizeSkill(value: string): string {
  const trimmed = value.trim();
  return CANONICAL.get(trimmed.toLowerCase()) ?? trimmed;
}

export const ALL_SKILLS = Object.keys(SKILLS);
