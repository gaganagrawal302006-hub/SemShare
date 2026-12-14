export type ResourceType =
  | "Notes"
  | "PYQ"
  | "Assignment"
  | "Practical Material"
  | "YouTube Video/Playlist"
  | "Other";

export type ResourceStatus = "Published" | "Draft" | "Unpublished" | "Pending Review";

export interface AcademicDetails {
  university: string;
  college: string;
  course: string;
  branch: string;
  scheme: string;
  batch: string;
  semester: string;
  subject: string;
  unit: string;
}

export interface Resource {
  id: string;
  title: string;
  description: string;
  type: ResourceType;
  tags: string[];
  fileName: string;
  fileSize: number;
  externalUrl: string;
  rating: number;
  reviewCount: number;
  helpfulVotes: number;
  status: ResourceStatus;
  uploadDate: string;
  updatedDate: string;
  owner: string;
  isMine: boolean;
  version: number;
  university: string;
  college: string;
  course: string;
  branch: string;
  scheme: string;
  batch: string;
  semester: string;
  subject: string;
  unit: string;
}

export interface ResourceFields extends AcademicDetails {
  title: string;
  description: string;
  type: ResourceType;
  tags: string;
  fileName: string;
  fileSize: number;
  externalUrl: string;
}

export function isResourceDiscoverable(resource: Pick<Resource, "status">): boolean {
  return resource.status === "Published";
}

export function getMyContributions(resources: Resource[]): Resource[] {
  return resources.filter((resource) => resource.isMine);
}

export const RESOURCE_TYPES: ResourceType[] = [
  "Notes",
  "PYQ",
  "Assignment",
  "Practical Material",
  "YouTube Video/Playlist",
  "Other",
];

export const RESOURCE_STATUSES: ResourceStatus[] = [
  "Published",
  "Draft",
  "Unpublished",
  "Pending Review",
];

export const DEMO_PROFILE: AcademicDetails = {
  university: "Meridian University",
  college: "School of Engineering",
  course: "B.Tech Computer Science",
  branch: "Computer Science & Engineering",
  scheme: "2022 Regulation",
  batch: "2024–28",
  semester: "Semester 5",
  subject: "Data Structures",
  unit: "Unit 3 · Trees",
};

export const ACADEMIC_OPTIONS: Record<keyof AcademicDetails, string[]> = {
  university: ["Meridian University", "Rivermark Institute of Technology"],
  college: ["School of Engineering", "College of Applied Sciences"],
  course: ["B.Tech Computer Science", "B.Tech Electrical Engineering", "B.Sc Mathematics"],
  branch: [
    "Computer Science & Engineering",
    "Electrical Engineering",
    "Information Technology",
    "Mathematics",
  ],
  scheme: ["2022 Regulation", "2020 Regulation", "2024 Regulation"],
  batch: ["2024–28", "2023–27", "2022–26"],
  semester: [
    "Semester 1",
    "Semester 2",
    "Semester 3",
    "Semester 4",
    "Semester 5",
    "Semester 6",
    "Semester 7",
    "Semester 8",
  ],
  subject: [
    "Data Structures",
    "Operating Systems",
    "Database Management Systems",
    "Computer Networks",
    "Discrete Mathematics",
  ],
  unit: ["Unit 1 · Foundations", "Unit 2 · Core concepts", "Unit 3 · Trees", "Unit 4 · Graphs"],
};

export const DEMO_RESOURCES: Resource[] = [
  {
    id: "resource-1",
    title: "Data structures quick revision",
    description: "A concise set of diagrams and worked examples for tree traversals and balancing.",
    type: "Notes",
    tags: ["trees", "revision", "diagrams"],
    fileName: "ds-trees-revision.pdf",
    fileSize: 2.4,
    externalUrl: "",
    rating: 4.9,
    reviewCount: 18,
    helpfulVotes: 42,
    status: "Published",
    uploadDate: "Dec 08, 2026",
    updatedDate: "Dec 12, 2026",
    owner: "You",
    isMine: true,
    version: 1,
    university: "Meridian University",
    college: "School of Engineering",
    course: "B.Tech Computer Science",
    branch: "Computer Science & Engineering",
    scheme: "2022 Regulation",
    batch: "2024–28",
    semester: "Semester 5",
    subject: "Data Structures",
    unit: "Unit 3 · Trees",
  },
  {
    id: "resource-2",
    title: "Operating Systems end-semester paper",
    description: "Previous-year questions with a clean scan of the original question paper.",
    type: "PYQ",
    tags: ["end semester", "2024", "exam prep"],
    fileName: "os-end-sem-2024.pdf",
    fileSize: 1.7,
    externalUrl: "",
    rating: 4.7,
    reviewCount: 12,
    helpfulVotes: 31,
    status: "Published",
    uploadDate: "Dec 04, 2026",
    updatedDate: "Dec 04, 2026",
    owner: "You",
    isMine: true,
    version: 1,
    university: "Meridian University",
    college: "School of Engineering",
    course: "B.Tech Computer Science",
    branch: "Computer Science & Engineering",
    scheme: "2022 Regulation",
    batch: "2024–28",
    semester: "Semester 5",
    subject: "Operating Systems",
    unit: "Unit 1 · Foundations",
  },
  {
    id: "resource-3",
    title: "Database normalization lab record",
    description: "Step-by-step practical write-up for functional dependencies and normalization.",
    type: "Practical Material",
    tags: ["lab", "normalization", "SQL"],
    fileName: "dbms-normalization-lab.pdf",
    fileSize: 3.2,
    externalUrl: "",
    rating: 4.8,
    reviewCount: 9,
    helpfulVotes: 27,
    status: "Pending Review",
    uploadDate: "Dec 11, 2026",
    updatedDate: "Dec 13, 2026",
    owner: "You",
    isMine: true,
    version: 1,
    university: "Meridian University",
    college: "School of Engineering",
    course: "B.Tech Computer Science",
    branch: "Computer Science & Engineering",
    scheme: "2022 Regulation",
    batch: "2024–28",
    semester: "Semester 5",
    subject: "Database Management Systems",
    unit: "Unit 2 · Core concepts",
  },
  {
    id: "resource-4",
    title: "Routing protocols — assignment 2",
    description: "My draft comparison of distance-vector and link-state routing protocols.",
    type: "Assignment",
    tags: ["routing", "assignment", "draft"],
    fileName: "cn-assignment-2-draft.pdf",
    fileSize: 1.1,
    externalUrl: "",
    rating: 0,
    reviewCount: 0,
    helpfulVotes: 0,
    status: "Draft",
    uploadDate: "Dec 13, 2026",
    updatedDate: "Dec 13, 2026",
    owner: "You",
    isMine: true,
    version: 1,
    university: "Meridian University",
    college: "School of Engineering",
    course: "B.Tech Computer Science",
    branch: "Computer Science & Engineering",
    scheme: "2022 Regulation",
    batch: "2024–28",
    semester: "Semester 5",
    subject: "Computer Networks",
    unit: "Unit 4 · Graphs",
  },
  {
    id: "resource-5",
    title: "OS concepts — lecture playlist",
    description: "A hand-picked video playlist covering processes, threads, and scheduling.",
    type: "YouTube Video/Playlist",
    tags: ["video", "processes", "playlist"],
    fileName: "YouTube playlist",
    fileSize: 0,
    externalUrl: "https://youtube.com/",
    rating: 4.6,
    reviewCount: 7,
    helpfulVotes: 18,
    status: "Unpublished",
    uploadDate: "Nov 28, 2026",
    updatedDate: "Dec 01, 2026",
    owner: "You",
    isMine: true,
    version: 1,
    university: "Meridian University",
    college: "School of Engineering",
    course: "B.Tech Computer Science",
    branch: "Computer Science & Engineering",
    scheme: "2022 Regulation",
    batch: "2024–28",
    semester: "Semester 5",
    subject: "Operating Systems",
    unit: "Unit 1 · Foundations",
  },
  {
    id: "resource-6",
    title: "Discrete mathematics midterm papers",
    description: "Two earlier midterm papers with marking notes for set theory and relations.",
    type: "PYQ",
    tags: ["midterm", "sets", "relations"],
    fileName: "discrete-math-midterms.zip",
    fileSize: 5.6,
    externalUrl: "",
    rating: 4.5,
    reviewCount: 11,
    helpfulVotes: 24,
    status: "Published",
    uploadDate: "Dec 02, 2026",
    updatedDate: "Dec 02, 2026",
    owner: "Anaya S.",
    isMine: false,
    version: 1,
    university: "Rivermark Institute of Technology",
    college: "College of Applied Sciences",
    course: "B.Sc Mathematics",
    branch: "Mathematics",
    scheme: "2020 Regulation",
    batch: "2023–27",
    semester: "Semester 3",
    subject: "Discrete Mathematics",
    unit: "Unit 2 · Core concepts",
  },
  {
    id: "resource-7",
    title: "Graph algorithms: a visual guide",
    description: "Color-coded walkthroughs for BFS, DFS, and shortest-path problems.",
    type: "Notes",
    tags: ["graphs", "visual guide", "algorithms"],
    fileName: "graph-algorithms-guide.pdf",
    fileSize: 2.8,
    externalUrl: "",
    rating: 4.9,
    reviewCount: 22,
    helpfulVotes: 56,
    status: "Published",
    uploadDate: "Dec 10, 2026",
    updatedDate: "Dec 10, 2026",
    owner: "Rohan M.",
    isMine: false,
    version: 2,
    university: "Meridian University",
    college: "School of Engineering",
    course: "B.Tech Computer Science",
    branch: "Computer Science & Engineering",
    scheme: "2022 Regulation",
    batch: "2024–28",
    semester: "Semester 5",
    subject: "Data Structures",
    unit: "Unit 4 · Graphs",
  },
  {
    id: "resource-8",
    title: "SQL joins and queries — practice set",
    description: "Short practice questions for joins, subqueries, and aggregate functions.",
    type: "Assignment",
    tags: ["SQL", "practice", "queries"],
    fileName: "sql-practice-set.pdf",
    fileSize: 0.9,
    externalUrl: "",
    rating: 4.4,
    reviewCount: 6,
    helpfulVotes: 14,
    status: "Published",
    uploadDate: "Dec 06, 2026",
    updatedDate: "Dec 07, 2026",
    owner: "Ishita K.",
    isMine: false,
    version: 1,
    university: "Meridian University",
    college: "School of Engineering",
    course: "B.Tech Computer Science",
    branch: "Computer Science & Engineering",
    scheme: "2022 Regulation",
    batch: "2024–28",
    semester: "Semester 5",
    subject: "Database Management Systems",
    unit: "Unit 2 · Core concepts",
  },
];