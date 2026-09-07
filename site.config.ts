// Site configuration (replaces site.toml). Validated by site/schema.ts.
export default {
  site: {
    title: "Digital Image Processing",
    language: "zh-CN",
    origin: "https://cateds.github.io",
    base: "/DigitalImageProcessing.md",
  },
  content: {
    root: "docs",
    exclude: ["superpowers/**"],
  },
  outputs: {
    llms: true,
  },
  nav: [
    { text: "Home", link: "/" },
    {
      text: "GitHub",
      link: "https://github.com/Cateds/DigitalImageProcessing.md",
      external: true,
    },
    { text: "Author", link: "https://cateds.github.io/", external: true },
    { text: "StudyHub", link: "https://www.study-hub.store/", external: true },
  ],
  sidebar: [
    { label: "Lectures", directory: "lectures" },
    { label: "Papers", directory: "papers" },
  ],
};
