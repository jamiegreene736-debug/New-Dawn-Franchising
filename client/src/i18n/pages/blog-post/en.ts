// English copy for a /blog/:slug article page. The source of truth: every translation is typed against this object.
// The article itself comes from the database and stays in English; this is the page chrome only.
const en = {
  backToAll: "Back to all articles",
  // Shown under the excerpt when non-empty. Empty in English; translations say the article is in English.
  englishNote: "",
  notFound: {
    eyebrow: "Article",
    title: "We can't find that article.",
    titleSoft: "It may have moved.",
    body: "This article may have been moved or no longer exists.",
  },
  cta: {
    eyebrow: "Next step",
    title: "Want to look closer?",
    titleSoft: "Ask us how the franchise works.",
    body: "Tell us about your plans and we will walk you through the property management franchise. We'll tell you plainly if it isn't a fit.",
    moreArticles: "More articles",
    requestInfo: "Request information",
  },
};

export default en;
