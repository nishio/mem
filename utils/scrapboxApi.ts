import { TScrapboxPageJSON } from "./TScrapboxPageJSON";

// The v1 endpoint (/api/pages/:project/:title) returns 404 even for existing
// pages (noticed in December 2026). v2 returns the page without its related pages, which
// are served from /links1hop and /links2hop.
const API_ROOT = "https://scrapbox.io/api/pages/v2";

type TRelatedPage = {
  title: string;
  titleLc: string;
  image: string | null;
  linksLc: string[];
};

const pageUrl = (project: string, title: string) =>
  `${API_ROOT}/${encodeURIComponent(project)}/${encodeURIComponent(title)}`;

// Related pages are an extra: if they cannot be fetched, show the page without
// them. Only the first 1000 related pages (one API page) are used.
const fetchRelated = async (
  url: string,
  key: "links1hop" | "links2hop"
): Promise<TRelatedPage[]> => {
  try {
    const response = await fetch(`${url}/${key}`);
    if (!response.ok) {
      throw new Error(`Scrapbox API returned ${response.status}`);
    }
    const items: TRelatedPage[] = (await response.json())[key] ?? [];
    // Keep only what is rendered; descriptions etc. make the page data heavy.
    return items.map(({ title, titleLc, image, linksLc }) => ({
      title,
      titleLc,
      image: image ?? null,
      linksLc: linksLc ?? [],
    }));
  } catch (e) {
    console.error(`Failed to fetch ${url}/${key}`, e);
    return [];
  }
};

/** Returns null if the page does not exist. Throws on other API errors. */
export const fetchScrapboxPage = async (
  project: string,
  title: string
): Promise<TScrapboxPageJSON | null> => {
  const url = pageUrl(project, title);
  const response = await fetch(url);
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Scrapbox API returned ${response.status} for ${url}`);
  }
  const json = await response.json();

  const [links1hop, links2hop] = await Promise.all([
    fetchRelated(url, "links1hop"),
    fetchRelated(url, "links2hop"),
  ]);

  // In v2, linksLc of a 2-hop page has all of its links. The 2-hop pages are
  // grouped by the links they share with this page, so keep only those.
  const ownLinks = new Set<string>(json.linksLc ?? []);
  return {
    ...json,
    relatedPages: {
      links1hop: links1hop.map(({ title, titleLc, image }) => ({
        title,
        titleLc,
        image,
      })),
      links2hop: links2hop.map((x) => ({
        ...x,
        linksLc: x.linksLc.filter((lc) => ownLinks.has(lc)),
      })),
    },
  };
};
