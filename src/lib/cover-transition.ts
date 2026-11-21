// A magazine cover and the reader's first page share a view-transition-name, so following
// a cover link morphs the cover into the reader. A name must be unique on a page: if two
// elements carry it, the browser abandons the whole transition, so render it on one
// cover per issue per page.

export const coverTransitionName = (issue: number) => `issue-cover-${issue}`;

export const coverTransitionStyle = (issue: number) =>
  `view-transition-name: ${coverTransitionName(issue)}; view-transition-class: issue-cover`;
