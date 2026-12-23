// The one-click role library: 32 common roles in eight functions. Each fills the form with title
// variants people really use, one to three must-have skills ("a | b" = either), the usual exclusions,
// and names the networks where that kind of work is visible (the first is the best place to start).
// Separate from ROLES in data.ts, which stays as it was in the single-page version. The same file is
// used by X-Ray Finder and Boolean Stringer, so it names networks by key instead of importing them.

/** Network keys as X-Ray Finder names them. */
export type LibNet = 'linkedin' | 'github' | 'stackoverflow' | 'dribbble' | 'behance' | 'figma' | 'instagram' | 'youtube' | 'medium' | 'producthunt' | 'x';

export interface LibraryRole {
  name: string;
  title: string;
  inc: string;
  exc: string;
  nets: LibNet[];
  /** The kind of role, where the title alone would be read wrongly (a solutions engineer sells). */
  fam?: 'eng' | 'data' | 'design' | 'gtm' | 'people';
}

export interface RoleGroup {
  id: string;
  label: string;
  roles: LibraryRole[];
}

const STD = 'intern, student';

export const ROLE_LIBRARY: RoleGroup[] = [
  {
    id: 'eng', label: 'Engineering', roles: [
      { name: 'Full stack engineer', title: 'Full Stack Engineer, Full Stack Developer, Software Engineer', inc: 'React, Node | Node.js', exc: STD, nets: ['github', 'linkedin', 'stackoverflow'] },
      { name: 'Backend engineer', title: 'Backend Engineer, Backend Developer, Software Engineer', inc: 'Go | Golang | Java | Python, PostgreSQL', exc: STD, nets: ['github', 'linkedin', 'stackoverflow'] },
      { name: 'Frontend engineer', title: 'Frontend Engineer, Frontend Developer, UI Engineer', inc: 'React, TypeScript', exc: STD, nets: ['github', 'linkedin', 'stackoverflow'] },
      { name: 'Mobile engineer', title: 'Mobile Engineer, iOS Engineer, Android Engineer, Mobile Developer', inc: 'Swift | Kotlin | Flutter | React Native', exc: STD, nets: ['github', 'linkedin', 'stackoverflow'] },
      { name: 'DevOps / SRE', title: 'DevOps Engineer, Site Reliability Engineer, SRE, Infrastructure Engineer', inc: 'Kubernetes, Terraform', exc: STD + ', helpdesk', nets: ['github', 'linkedin', 'stackoverflow'] },
      { name: 'Platform engineer', title: 'Platform Engineer, Infrastructure Engineer, Cloud Engineer', inc: 'Kubernetes, AWS | GCP | Azure', exc: STD, nets: ['github', 'linkedin'] },
      { name: 'Security engineer', title: 'Security Engineer, Application Security Engineer, Cloud Security Engineer', inc: 'AppSec | threat modeling', exc: STD + ', helpdesk', nets: ['linkedin', 'github'] },
      { name: 'QA engineer', title: 'QA Engineer, Test Automation Engineer, SDET, Quality Engineer', inc: 'Playwright | Cypress | Selenium', exc: STD + ', manual tester', nets: ['linkedin', 'github'] },
      { name: 'Engineering manager', title: 'Engineering Manager, Head of Engineering, Engineering Lead', inc: 'hiring, team', exc: STD + ', recruiter', nets: ['linkedin'] },
    ],
  },
  {
    id: 'data', label: 'Data & AI', roles: [
      { name: 'AI engineer', title: 'AI Engineer, LLM Engineer, Applied AI Engineer', inc: 'LLM | RAG, Python', exc: STD, nets: ['github', 'linkedin', 'x'] },
      { name: 'ML engineer', title: 'Machine Learning Engineer, ML Engineer, Applied Scientist', inc: 'PyTorch | TensorFlow', exc: STD, nets: ['github', 'linkedin'] },
      { name: 'Data engineer', title: 'Data Engineer, Analytics Engineer, Data Platform Engineer', inc: 'SQL, dbt | Airflow | Spark', exc: STD, nets: ['linkedin', 'github'] },
      { name: 'Data scientist', title: 'Data Scientist, Senior Data Scientist, Decision Scientist', inc: 'Python, statistics | experimentation', exc: STD, nets: ['linkedin', 'github', 'medium'] },
      { name: 'Data analyst', title: 'Data Analyst, Business Analyst, Product Analyst', inc: 'SQL, Tableau | Looker | Power BI', exc: STD, nets: ['linkedin'] },
    ],
  },
  {
    id: 'design', label: 'Design', roles: [
      { name: 'Product designer', title: 'Product Designer, UX Designer, UI/UX Designer', inc: 'Figma, design systems', exc: STD + ', graphic designer', nets: ['dribbble', 'linkedin', 'figma', 'behance'] },
      { name: 'UX researcher', title: 'UX Researcher, User Researcher, Design Researcher', inc: 'usability testing | user interviews', exc: STD, nets: ['linkedin', 'medium'], fam: 'design' },
      { name: 'Brand designer', title: 'Brand Designer, Visual Designer, Graphic Designer, Art Director', inc: 'brand identity', exc: STD, nets: ['behance', 'dribbble', 'instagram'] },
      { name: 'Motion designer', title: 'Motion Designer, Motion Graphics Designer, Animator', inc: 'After Effects | Lottie', exc: STD, nets: ['dribbble', 'behance', 'youtube'] },
    ],
  },
  {
    id: 'product', label: 'Product', roles: [
      { name: 'Product manager', title: 'Product Manager, Senior Product Manager, Product Owner', inc: 'B2B | SaaS', exc: STD + ', project manager', nets: ['linkedin', 'producthunt', 'medium'] },
      { name: 'Technical PM', title: 'Technical Product Manager, Platform Product Manager, API Product Manager', inc: 'API | platform', exc: STD, nets: ['linkedin'] },
    ],
  },
  {
    id: 'marketing', label: 'Marketing', roles: [
      { name: 'Performance marketer', title: 'Performance Marketer, Growth Marketer, Paid Media Manager', inc: 'Meta Ads | Google Ads', exc: STD + ', junior', nets: ['linkedin', 'x'] },
      { name: 'Content marketer', title: 'Content Marketing Manager, Content Strategist, Content Writer', inc: 'B2B | SaaS, SEO', exc: STD + ', freelance', nets: ['linkedin', 'medium', 'x'] },
      { name: 'Product marketer', title: 'Product Marketing Manager, PMM, Product Marketer', inc: 'go-to-market | positioning', exc: STD, nets: ['linkedin', 'producthunt'] },
      { name: 'SEO specialist', title: 'SEO Specialist, SEO Manager, Organic Growth Manager', inc: 'technical SEO | Ahrefs', exc: STD, nets: ['linkedin', 'x'] },
    ],
  },
  {
    id: 'sales', label: 'Sales & success', roles: [
      { name: 'Account executive', title: 'Account Executive, Enterprise Account Executive, Mid-Market Account Executive', inc: 'SaaS, quota', exc: STD + ', retail', nets: ['linkedin'] },
      { name: 'SDR / BDR', title: 'Sales Development Representative, Business Development Representative, SDR, BDR', inc: 'SaaS, outbound', exc: STD, nets: ['linkedin'], fam: 'gtm' },
      { name: 'Customer success', title: 'Customer Success Manager, Account Manager, CSM', inc: 'SaaS, renewals | churn', exc: STD + ', call center', nets: ['linkedin'] },
      { name: 'Solutions engineer', title: 'Solutions Engineer, Sales Engineer, Solutions Consultant, Pre-Sales Engineer', inc: 'SaaS, demos | API', exc: STD, nets: ['linkedin'], fam: 'gtm' },
    ],
  },
  {
    id: 'people', label: 'People', roles: [
      { name: 'Technical recruiter', title: 'Technical Recruiter, Sourcer, Talent Acquisition Partner', inc: 'engineering hiring | tech hiring', exc: STD + ', agency', nets: ['linkedin'] },
      { name: 'People partner', title: 'People Partner, HR Business Partner, HRBP, People Operations Manager', inc: 'employee relations | performance management', exc: STD, nets: ['linkedin'] },
    ],
  },
  {
    id: 'ops', label: 'Ops & finance', roles: [
      { name: 'FP&A analyst', title: 'FP&A Analyst, Financial Analyst, Finance Manager', inc: 'forecasting | budgeting, SaaS', exc: STD + ', accountant', nets: ['linkedin'] },
      { name: 'Operations manager', title: 'Operations Manager, Business Operations Manager, BizOps Manager', inc: 'process | SQL', exc: STD, nets: ['linkedin'] },
    ],
  },
];

export const LIBRARY_COUNT = ROLE_LIBRARY.reduce((n, g) => n + g.roles.length, 0);

/** The library role whose titles are exactly these, so the page knows which role is loaded. */
export const findLibraryRole = (title: string): LibraryRole | null => {
  const t = title.trim();
  for (const g of ROLE_LIBRARY) for (const r of g.roles) if (r.title === t) return r;
  return null;
};

export const groupOf = (r: LibraryRole | null): string =>
  (r && ROLE_LIBRARY.find((g) => g.roles.includes(r))?.id) || ROLE_LIBRARY[0].id;
