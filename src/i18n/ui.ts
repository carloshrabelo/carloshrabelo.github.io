export const languages = {
  "pt-br": {
    label: "Português",
    htmlLang: "pt-BR",
    ogLocale: "pt_BR",
    path: "/",
  },
  en: { label: "English", htmlLang: "en", ogLocale: "en_US", path: "/en/" },
} as const

export type Lang = keyof typeof languages
export const defaultLang: Lang = "pt-br"

export const ui = {
  "pt-br": {
    "site.title": "Carlos Henrique Rabelo",
    "site.description":
      "Site pessoal de Engenheiro Front-End, sempre em busca do conhecimento.",
    "about.desc":
      "Engenheiro Front-End com mais de 10 anos de experiência criando interfaces web com React e TypeScript, com foco em design systems, qualidade de código e performance. Zoukeiro nas horas vagas: assim como a dança, codificação também é uma forma de arte.",
    curriculum: "Currículo",
    contacts: "contatos",
    present: "atual",
    formation: "formação",
    languages: "idiomas",
    knowledges: "Conhecimentos",
    "professional experience": "Experiência Profissional",
    projects: "projetos",
    "personal projects": "projetos pessoais",
    "personal projects.nav": "Projetos",
    "personal projects.intro":
      "Projetos que desenvolvo por conta própria, do design ao deploy, para explorar ideias e tecnologias novas.",
    "cv.download": "Baixar CV (PDF)",
    "source.code": "Código-fonte deste site",
    "project.site": "Site",
    "project.code": "Código",
    portuguese: "Português",
    english: "Inglês",
    native: "Nativo",
    fluent: "Fluente",
    "lang.switch": "Mudar idioma para",
    "nav.label": "Navegação principal",
    "notFound.title": "Página não encontrada",
    "notFound.text": "A página que você procura não existe.",
    "notFound.back": "Voltar para o currículo",
  },
  en: {
    "site.title": "Carlos Henrique Rabelo",
    "site.description":
      "Personal website of a Front-End Engineer, always in pursuit of knowledge.",
    "about.desc":
      "Front-End Engineer with 10+ years of experience building web interfaces with React and TypeScript, focused on design systems, code quality and performance. Zoukeiro in his spare time: like dance, coding is also an art form.",
    curriculum: "Curriculum",
    contacts: "contacts",
    present: "present",
    formation: "formation",
    languages: "languages",
    knowledges: "knowledges",
    "professional experience": "Professional experience",
    projects: "projects",
    "personal projects": "personal projects",
    "personal projects.nav": "Projects",
    "personal projects.intro":
      "Projects I build on my own, from design to deployment, to explore new ideas and technologies.",
    "cv.download": "Download CV (PDF)",
    "source.code": "Source code of this site",
    "project.site": "Website",
    "project.code": "Code",
    portuguese: "Portuguese",
    english: "English",
    native: "Native",
    fluent: "Fluent",
    "lang.switch": "Switch language to",
    "nav.label": "Main navigation",
    "notFound.title": "Page not found",
    "notFound.text": "The page you are looking for does not exist.",
    "notFound.back": "Back to the curriculum",
  },
} as const satisfies Record<Lang, Record<string, string>>

export type UIKey = keyof (typeof ui)["pt-br"]
