import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { locales } from "../i18n/config";
import {
  galleryRows,
  mediaAspect,
  moodboardRows,
  nextProject,
  parseProjectId,
  projectDetails,
  projectTitle,
  sectionNumber,
  sortProjects,
  type ProjectSummary,
} from "./projects";

const project = (overrides: Partial<ProjectSummary>): ProjectSummary => ({
  slug: "villa",
  group: "professional",
  order: 1,
  title: "Villa",
  ...overrides,
});

describe("parseProjectId", () => {
  it("reads locale and slug from the file path", () => {
    expect(parseProjectId("it/villa-castana-pavia")).toEqual({ locale: "it", slug: "villa-castana-pavia" });
  });

  it("rejects files outside a locale folder", () => {
    expect(() => parseProjectId("villa-castana-pavia")).toThrow();
    expect(() => parseProjectId("fr/villa")).toThrow();
    expect(() => parseProjectId("it/2024/villa")).toThrow();
  });
});

describe("sortProjects", () => {
  it("orders by `order`, then by title, without changing the input", () => {
    const input = [
      project({ slug: "c", order: 2, title: "Caracas" }),
      project({ slug: "b", order: 1, title: "Milano" }),
      project({ slug: "a", order: 1, title: "Castana" }),
    ];
    expect(sortProjects(input).map((item) => item.slug)).toEqual(["a", "b", "c"]);
    expect(input[0].slug).toBe("c");
  });
});

describe("nextProject", () => {
  const projects = [
    project({ slug: "one", order: 1 }),
    project({ slug: "two", order: 2 }),
    project({ slug: "uni", group: "university", order: 3 }),
  ];

  it("returns the following project of the single list, whatever its group", () => {
    expect(nextProject(projects, projects[0])?.slug).toBe("two");
    expect(nextProject(projects, projects[1])?.slug).toBe("uni");
  });

  it("starts again from the first after the last one", () => {
    expect(nextProject(projects, projects[2])?.slug).toBe("one");
  });

  it("returns nothing when there is a single project", () => {
    expect(nextProject([projects[0]], projects[0])).toBeUndefined();
  });
});

describe("projectTitle", () => {
  it("joins name and place with a dash", () => {
    expect(projectTitle({ title: "Villa privata", location: "Oltrepò Pavese (PV), Italia" })).toBe(
      "Villa privata – Oltrepò Pavese (PV), Italia"
    );
  });

  it("keeps the name alone without a place", () => {
    expect(projectTitle({ title: "Villa privata" })).toBe("Villa privata");
  });
});

describe("projectDetails", () => {
  it("shows the type of work of a professional project, without year", () => {
    expect(projectDetails({ group: "professional", type: "Interior design" })).toBe("Interior design");
  });

  it("shows the course of a university project", () => {
    expect(projectDetails({ group: "university", course: "Workshop MID" })).toBe("Workshop MID");
  });

  it("is empty without details", () => {
    expect(projectDetails({ group: "professional" })).toBe("");
  });
});

describe("sectionNumber", () => {
  it("pads to two digits", () => {
    expect(sectionNumber(0)).toBe("01");
    expect(sectionNumber(11)).toBe("12");
  });
});

describe("galleryRows", () => {
  it("gives 8 columns to a photo and 4 to a drawing next to it", () => {
    const rows = galleryRows([{ kind: "render" }, { kind: "plan" }]);
    expect(rows.map((row) => row.map((cell) => cell.span))).toEqual([[8, 4]]);
  });

  it("splits two images of the same nature in half and a lone image full width", () => {
    const rows = galleryRows([{ kind: "plan" }, { kind: "concept" }, { kind: "photo" }]);
    expect(rows.map((row) => row.map((cell) => cell.span))).toEqual([[6, 6], [12]]);
  });
});

describe("mediaAspect", () => {
  it("uses 4:3 for photos and 7:8 for drawings", () => {
    expect(mediaAspect("photo", 6)).toBe("aspect-4/3");
    expect(mediaAspect("plan", 6)).toBe("aspect-7/8");
  });

  it("matches the photo height for a drawing in 4 columns", () => {
    expect(mediaAspect("plan", 4)).toContain("tablet:aspect-[377/584]");
  });

  it("goes 16:9 at full width on desktop", () => {
    expect(mediaAspect("concept", 12)).toContain("tablet:aspect-[1180/664]");
  });
});

describe("projects collection files", () => {
  const root = join(process.cwd(), "src/content/projects");
  const slugsOf = (locale: string) =>
    readdirSync(join(root, locale))
      .filter((file) => file.endsWith(".md"))
      .sort();
  /** Lines that must not change between translations: group, order, images. */
  const sharedLines = (locale: string, file: string) =>
    readFileSync(join(root, locale, file), "utf8")
      .split("\n")
      .filter((line) => /^\s*(group|order|placeholder|teamwork|kind):|src:/.test(line));

  it("has the same projects in every locale (D-021, D-084)", () => {
    for (const locale of locales) {
      expect(slugsOf(locale)).toEqual(slugsOf("it"));
    }
  });

  it("keeps group, order and images identical across translations", () => {
    for (const file of slugsOf("it")) {
      for (const locale of locales) {
        expect(sharedLines(locale, file), `${locale}/${file}`).toEqual(sharedLines("it", file));
      }
    }
  });
});

describe("moodboardRows", () => {
  it("splits the cards into rows of three", () => {
    const rows = moodboardRows([1, 2, 3, 4, 5, 6, 7]);
    expect(rows.map((row) => row.map(({ item }) => item))).toEqual([[1, 2, 3], [4, 5, 6], [7]]);
  });

  it("alternates large and small widths from row to row", () => {
    const rows = moodboardRows([1, 2, 3, 4, 5, 6]);
    expect(rows[0].map(({ weight }) => weight)).toEqual([1.6, 1, 1.25]);
    expect(rows[1].map(({ weight }) => weight)).toEqual([1, 1.35, 1.7]);
  });

  it("returns no rows without cards", () => {
    expect(moodboardRows([])).toEqual([]);
  });
});
