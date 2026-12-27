export const languages = {
  "pt-br": {
    label: "Português",
    htmlLang: "pt-BR",
    ogLocale: "pt_BR",
    path: "/pt/",
  },
  en: { label: "English", htmlLang: "en", ogLocale: "en_US", path: "/" },
} as const

export type Lang = keyof typeof languages

/** Sections of the snippets page, in order. */
export const snippetSections = ["utils", "tanstack", "react", "tests"] as const
export const defaultLang: Lang = "en"

export const ui = {
  "pt-br": {
    "site.title": "Carlos Henrique Rabelo",
    "site.description":
      "Engenheiro Front-End em Lisboa, Portugal, para trabalho presencial, híbrido ou remoto. Mais de 10 anos com React e TypeScript: design systems e performance.",
    "seo.home.title":
      "Carlos Henrique Rabelo – Engenheiro Front-End em Lisboa e remoto",
    "about.desc":
      "Engenheiro Front-End com mais de 10 anos de experiência criando interfaces web com React e TypeScript, com foco em design systems, qualidade de código e performance. Zoukeiro nas horas vagas: assim como a dança, codificação também é uma forma de arte.",
    "cv.summary":
      "Mais de 10 anos criando interfaces web com React e TypeScript, com foco em design systems, qualidade de código e performance.",
    curriculum: "Currículo",
    contacts: "contatos",
    present: "atual",
    formation: "formação",
    languages: "idiomas",
    knowledges: "Competências",
    "earlier experience": "Experiência anterior",
    "theme.toggle": "Alternar tema claro/escuro",
    phone: "Telefone",
    via: "pela",
    headline: "Engenheiro Front-End",
    location: "Lisboa, Portugal",
    "professional experience": "Experiência Profissional",
    projects: "projetos",
    "personal projects": "projetos pessoais",
    "personal projects.nav": "Projetos",
    "personal projects.intro":
      "Projetos que desenvolvo por conta própria, do design ao deploy, para explorar ideias e tecnologias novas.",
    snippets: "snippets",
    "snippets.nav": "Snippets",
    "snippets.intro":
      "Trechos de código que reaproveito entre projetos: funções utilitárias, hooks e configuração de testes, cada um com os seus testes quando tem.",
    "snippet.copy": "Copiar código",
    "snippet.copied": "Copiado",
    "snippet.files": "Arquivos",
    "snippet.source": "Código original",
    "snippets.utils": "Utilitários",
    "blog.nav": "Blog",
    "blog.title": "Blog",
    "blog.intro":
      "Abordagens técnicas que uso no dia a dia e por que escolhi cada uma: o problema, as opções e o que mudou depois.",
    "blog.back": "Todos os posts",
    "blog.read": "Ler",
    "blog.related": "Snippets deste post",
    "blog.rss": "RSS do blog",
    "snippets.filter": "Filtrar por tag",
    "snippets.filterAll": "Todos",
    "snippet.posts": "No blog",
    "snippets.tanstack": "TanStack Query",
    "snippets.react": "React",
    "snippets.tests": "Testes",
    "snippets.group.hooks": "Hooks",
    "cv.download": "Baixar CV (PDF)",
    "source.code": "Código-fonte deste site",
    "project.code": "Código",
    portuguese: "Português",
    english: "Inglês",
    native: "Nativo",
    fluent: "Fluente",
    "lang.switch": "Mudar idioma para",
    "lang.label": "Idioma",
    "nav.label": "Navegação principal",
    "notFound.title": "Página não encontrada",
    "notFound.text": "A página que você procura não existe.",
    "notFound.back": "Voltar para o currículo",
  },
  en: {
    "site.title": "Carlos Henrique Rabelo",
    "site.description":
      "Front-End Engineer in Lisbon, Portugal, open to on-site, hybrid or remote work. 10+ years with React and TypeScript: design systems and performance.",
    "seo.home.title":
      "Carlos Henrique Rabelo – Front-End Engineer, Lisbon & Remote",
    "about.desc":
      "Front-End Engineer with 10+ years of experience building web interfaces with React and TypeScript, focused on design systems, code quality and performance. Zoukeiro in his spare time: like dance, coding is also an art form.",
    "cv.summary":
      "10+ years building web interfaces with React and TypeScript, focused on design systems, code quality and performance.",
    curriculum: "Curriculum",
    contacts: "contacts",
    present: "present",
    formation: "Education",
    languages: "languages",
    knowledges: "Skills",
    "earlier experience": "Earlier experience",
    "theme.toggle": "Toggle light/dark theme",
    phone: "Phone",
    via: "via",
    headline: "Front-End Engineer",
    location: "Lisbon, Portugal",
    "professional experience": "Professional experience",
    projects: "projects",
    "personal projects": "personal projects",
    "personal projects.nav": "Projects",
    "personal projects.intro":
      "Projects I build on my own, from design to deployment, to explore new ideas and technologies.",
    snippets: "snippets",
    "snippets.nav": "Snippets",
    "snippets.intro":
      "Code snippets I reuse across projects: utility functions, hooks and test setup, each with its tests when it has them.",
    "snippet.copy": "Copy code",
    "snippet.copied": "Copied",
    "snippet.files": "Files",
    "snippet.source": "Original code",
    "snippets.utils": "Utilities",
    "blog.nav": "Blog",
    "blog.title": "Blog",
    "blog.intro":
      "Technical approaches I use day to day and why I chose each one: the problem, the options and what changed afterwards.",
    "blog.back": "All posts",
    "blog.read": "Read",
    "blog.related": "Snippets from this post",
    "blog.rss": "Blog RSS",
    "snippets.filter": "Filter by tag",
    "snippets.filterAll": "All",
    "snippet.posts": "On the blog",
    "snippets.tanstack": "TanStack Query",
    "snippets.react": "React",
    "snippets.tests": "Tests",
    "snippets.group.hooks": "Hooks",
    "cv.download": "Download CV (PDF)",
    "source.code": "Source code of this site",
    "project.code": "Code",
    portuguese: "Portuguese",
    english: "English",
    native: "Native",
    fluent: "Fluent",
    "lang.switch": "Switch language to",
    "lang.label": "Language",
    "nav.label": "Main navigation",
    "notFound.title": "Page not found",
    "notFound.text": "The page you are looking for does not exist.",
    "notFound.back": "Back to the curriculum",
  },
} as const satisfies Record<Lang, Record<string, string>>

export type UIKey = keyof (typeof ui)["pt-br"]
