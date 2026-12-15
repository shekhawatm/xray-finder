// This tool's page config: which tool it is, where both tools live, and its landing copy.
import type { SiteConfig } from './shared/types';

export const site: SiteConfig = {
  self: "xray",
  links: {
    xray: "https://xray-finder.vercel.app/",
    stringer: "https://boolean-search-stringer.vercel.app/"
  },
  landing: {
    appName: "X-Ray Finder",
    hero: {
      eyebrow: "Free · No sign-in",
      title: "Find the people others miss.",
      sub: "Precise Google X-ray searches for LinkedIn, GitHub and 14 more networks.",
      mark: "others miss"
    },
    stats: [
      ["16", "Networks to search"],
      ["32", "Word limit, checked live"],
      ["0", "Sign-ups or tracking"]
    ],
    howTitle: "Three steps. Zero guesswork.",
    howSub: "Pick a network, describe the person, open the search.",
    steps: [
      [
        "Pick a network",
        "LinkedIn, GitHub, Dribbble and 13 more."
      ],
      [
        "Describe who you want",
        "Titles, skills and places, or paste a job description."
      ],
      [
        "Open the search",
        "In Google or the network itself. Copy it or save it."
      ]
    ],
    featTitle: "Small tool. Sharp edges.",
    featSub: "Everything a sourcer needs, nothing they don't.",
    features: [
      [
        "globe",
        "16 networks",
        "The right site: filter for each one."
      ],
      [
        "layers",
        "Builder or raw string",
        "Fill in boxes, or write it yourself."
      ],
      [
        "spark",
        "Operators, explained",
        "Tap one to see what it does."
      ],
      [
        "doc",
        "Paste a job description",
        "It finds the title for you."
      ],
      [
        "gauge",
        "Google word counter",
        "Stay under Google's 32-word limit."
      ],
      [
        "bookmark",
        "Saved searches",
        "Kept in your browser, nowhere else."
      ]
    ],
    ctaTitle: "Find them faster.",
    ctaText: "Free forever. No sign-in, no tracking.",
    other: {
      name: "Boolean Stringer",
      url: "https://boolean-search-stringer.vercel.app/"
    },
    by: "Manish Shekhawat",
    byUrl: "https://manish-portfolio-sepia.vercel.app/"
  }
};
