import type { ComponentProps } from "astro/types";
import { stat } from "node:fs/promises";
import type Icon from "../components/Icon.astro";
import {
  getCourses,
  getCvCopy,
  getEducation,
  getHomeCopy,
  getProfile,
  getProjects,
  getTalks,
  getWork,
  withDescriptions,
} from "./content.ts";
import {
  hyphenated,
  formatCountry,
  formatEntryDate,
  formatEntryRange,
  formatFileSize,
} from "./format.ts";
import { arrowTail, leavesSite, writtenAddress } from "./links.ts";
import { routes } from "./routes.ts";
import { fill } from "./template.ts";

type IconName = ComponentProps<typeof Icon>["name"];

// The icon in front of each profile in the CV's contact band, by its domain.
const profileIcons: Record<string, IconName> = {
  "github.com": "brand-github",
  "linkedin.com": "brand-linkedin",
  "x.com": "brand-x",
};

function profileIcon(href: string): IconName {
  const icon = profileIcons[new URL(href).hostname.replace(/^www\./, "")];
  if (icon === undefined) {
    throw new Error(`The CV has no icon for ${href}: add one to profileIcons.`);
  }
  return icon;
}

// An address written out on the CV, as a link. One on this site is
// written in full.
function address(href: string) {
  const url = leavesSite(href)
    ? href
    : new URL(href, import.meta.env.SITE).href;
  return { href: url, text: writtenAddress(url) };
}

function onCv<Entry extends { data: { cv: boolean } }>(
  entries: readonly Entry[],
): Entry[] {
  return entries.filter(({ data }) => data.cv);
}

// An entry after Experience, which the CV writes on one line: the title (a
// link when the entry has one) · where. A talk's or a course's description
// is for Home only.
function oneLine<Description = undefined>(
  {
    data,
  }: {
    data: {
      title: string;
      subtitle?: string | undefined;
      link?: string | undefined;
    };
  },
  date: string,
  description?: Description,
) {
  return {
    date,
    title: data.title,
    where: data.subtitle,
    // A linked title ends in the arrow, kept with its last word.
    link:
      data.link === undefined
        ? undefined
        : { ...address(data.link), ...arrowTail(data.title) },
    description,
  };
}

// An entry's description: its Markdown, for the Markdown CV, and its body
// rendered, for the PDF.
function description<Content>(entry: {
  body?: string | undefined;
  Content: Content;
}) {
  return { markdown: (entry.body ?? "").trim(), Content: entry.Content };
}

// What both CV downloads show, from the collections (DESIGN.md, CV PDF):
// nothing is written for them. Each download leaves out a section without
// entries.
export async function getCv() {
  const [copy, cvCopy, profile, work, projects, talks, courses, education] =
    await Promise.all([
      getHomeCopy(),
      getCvCopy(),
      getProfile(),
      getWork().then(onCv).then(withDescriptions),
      getProjects().then(onCv).then(withDescriptions),
      getTalks().then(onCv).then(withDescriptions),
      getCourses().then(onCv).then(withDescriptions),
      getEducation().then(onCv).then(withDescriptions),
    ]);
  const site = import.meta.env.SITE;
  const isEmail = (href: string) => href.startsWith("mailto:");

  return {
    title: fill(cvCopy.title, { name: profile.name }),
    name: profile.name,
    role: fill(copy.role, {
      role: profile.role,
      city: profile.city,
      country: formatCountry(profile.country),
    }),
    contact: [
      ...profile.contact
        .filter(({ href }) => isEmail(href))
        .map(({ href }) => ({ ...address(href), icon: "mail" as const })),
      { ...address(site), icon: "world" as const },
      ...profile.contact
        .filter(({ href }) => !isEmail(href))
        .map(({ href }) => ({ ...address(href), icon: profileIcon(href) })),
    ],
    about: { title: copy.about, paragraphs: profile.about },
    experience: {
      title: cvCopy.experience,
      jobs: work.map((job) => ({
        dates: formatEntryRange(job.data, copy.present),
        company: job.data.title,
        place: job.data.place,
        role: job.data.subtitle,
        description: description(job),
      })),
    },
    projects: {
      title: copy.projects,
      entries: projects.map((project) =>
        oneLine(
          project,
          formatEntryDate(project.data.date),
          description(project),
        ),
      ),
    },
    speaking: {
      title: copy.speaking,
      entries: talks.map((talk) =>
        oneLine(talk, formatEntryDate(talk.data.date)),
      ),
    },
    teaching: {
      title: copy.teaching,
      entries: courses.map((course) =>
        oneLine(course, formatEntryDate(course.data.date)),
      ),
    },
    education: {
      title: copy.education,
      entries: education.map((degree) =>
        oneLine(
          degree,
          formatEntryRange(degree.data, copy.present),
          description(degree),
        ),
      ),
    },
    skills: { title: cvCopy.skills, groups: profile.skills },
  };
}

// The CV as Markdown, for AI tools and agents: the PDF's sections, in the
// same order, so the two downloads never disagree.
export async function renderCvMarkdown(): Promise<string> {
  const cv = await getCv();
  // A section without entries is left out, as on the PDF.
  const section = (
    title: string,
    entries: readonly string[],
    separator = "\n",
  ) =>
    entries.length > 0 ? [`## ${title}\n\n${entries.join(separator)}`] : [];
  // An entry's line: the date, then title · where · address, as the PDF's
  // one line (with the address written out: a reader of text can't click).
  // A description of several paragraphs follows on the same line.
  const line = (entry: {
    date: string;
    title: string;
    where: string | undefined;
    link: { text: string } | undefined;
    description: { markdown: string } | undefined;
  }) => {
    const head = [entry.title, entry.where, entry.link?.text]
      .filter((part) => part !== undefined)
      .join(" · ");
    const text = entry.description?.markdown.replace(/\s+/g, " ") ?? "";
    return text === ""
      ? `- ${entry.date}: ${head}`
      : `- ${entry.date}: ${head}. ${text}`;
  };

  return [
    `# ${cv.name}`,
    cv.role,
    cv.contact.map(({ text }) => text).join(" · "),
    ...section(cv.about.title, cv.about.paragraphs, "\n\n"),
    ...section(
      cv.experience.title,
      cv.experience.jobs.map((job) =>
        [
          `### ${job.company} · ${job.place}`,
          [job.role, job.dates]
            .filter((part) => part !== undefined)
            .join(" · "),
          ...(job.description.markdown === ""
            ? []
            : ["", job.description.markdown]),
        ].join("\n"),
      ),
      "\n\n",
    ),
    ...[cv.projects, cv.speaking, cv.teaching, cv.education].flatMap(
      ({ title, entries }) => section(title, entries.map(line)),
    ),
    ...section(
      cv.skills.title,
      cv.skills.groups.map(({ label, text }) => `- ${label}: ${text}`),
    ),
  ]
    .join("\n\n")
    .concat("\n");
}

export async function getCvFormats() {
  const [sizes, copy, profile] = await Promise.all([
    getCvSizes(),
    getCvCopy(),
    getProfile(),
  ]);
  const { pdf, markdown } = copy.formats;
  const file = fill(copy.file, { name: hyphenated(profile.name) });
  return [
    {
      ...pdf,
      href: routes.cvPdf,
      download: `${file}.pdf`,
      size: formatFileSize(sizes.pdf),
      icon: "file-text",
    },
    {
      ...markdown,
      href: routes.cvMarkdown,
      download: `${file}.md`,
      size: formatFileSize(sizes.markdown),
      icon: "markdown",
    },
  ] as const;
}

// The size of the printed PDF. While it's being printed (the `cv` mode) it
// doesn't exist yet, and the pages of that build aren't kept.
async function getPdfSize(): Promise<number> {
  if (import.meta.env.MODE === "cv") {
    return 0;
  }
  try {
    // Relative to the project root, where Astro runs; bundling moves this module.
    return (await stat("public/cv.pdf")).size;
  } catch (error) {
    throw new Error(
      "public/cv.pdf is missing: print it with `npm run cv` (`npm run build` does too).",
      { cause: error },
    );
  }
}

async function getCvSizes() {
  const [pdf, markdown] = await Promise.all([getPdfSize(), renderCvMarkdown()]);
  return {
    pdf,
    markdown: Buffer.byteLength(markdown, "utf8"),
  };
}
