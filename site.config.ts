import { defineSiteConfig } from "./src/config";

export default defineSiteConfig({
  title: "Digital Image Processing",
  subtitle: "数字图像处理",
  description:
    "Lecture notes for Digital Image Processing (DIP) course @ 2026-2027 Autumn, Glasgow College, UESTC.",
  lang: "zh-CN",
  origin: "https://cateds.github.io",
  repository: {
    owner: "Cateds",
    name: "DigitalImageProcessing.md",
  },
  nav: [
    { label: "Home", href: "/" },
    { label: "Lectures", href: "/lectures/lec1/" },
    { label: "Papers", href: "/papers/formula/" },
    {
      label: "GitHub",
      href: "https://github.com/Cateds/DigitalImageProcessing.md",
      external: true,
    },
    { label: "Author", href: "https://cateds.github.io/", external: true },
    { label: "StudyHub", href: "https://www.study-hub.store/", external: true },
  ],
  sidebar: [
    {
      label: "Lectures",
      description: "课堂讲义与核心推导",
      autogenerate: { directory: "lectures" },
    },
    {
      label: "Papers",
      description: "公式汇总与往年题知识点",
      autogenerate: { directory: "papers" },
    },
  ],
});
