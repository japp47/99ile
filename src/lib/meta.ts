import { pageTitle } from "./titles";

/** The site's own description: index.html carries the same text (a test in seo.test.ts keeps them equal). */
export const SITE_DESCRIPTION =
  "99ile is free CAT prep: VARC and DILR practice where every wrong option is explained and every logic set is solved in code, with a plan that fits the time you have.";

function tag(): HTMLMetaElement {
  let m = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (!m) {
    m = document.createElement("meta");
    m.name = "description";
    document.head.appendChild(m);
  }
  return m;
}

/** With text, sets the description. Without, puts back the site's own. */
export function setDescription(text?: string) {
  tag().content = text ?? SITE_DESCRIPTION;
}

/** A page about one thing (a set, a guide) names itself once it knows what it is; the router set the general name first. */
export function setPage(name: string, description?: string) {
  document.title = pageTitle(name);
  if (description) setDescription(description);
}

/** Asks search not to index this page (a personal one); without the flag, takes the request back. Search reads it after the page runs. */
export function setNoindex(on: boolean) {
  let m = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
  if (!on) {
    m?.remove();
    return;
  }
  if (!m) {
    m = document.createElement("meta");
    m.name = "robots";
    document.head.appendChild(m);
  }
  m.content = "noindex";
}
