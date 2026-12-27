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
      "Engenheiro front-end e zoukeiro nas horas vagas. Assim como a dança, codificação também é uma forma de arte.",
    curriculum: "Currículo",
    contacts: "contatos",
    present: "atual",
    formation: "formação",
    languages: "idiomas",
    knowledges: "Conhecimentos",
    "professional experience": "Experiência Profissional",
    projects: "projetos",
    portuguese: "Português",
    english: "Inglês",
    native: "Nativo",
    advanced: "Avançado",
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
      "Front-end engineer and zoukeiro in his spare time. Like dance, coding is also an art form.",
    curriculum: "Curriculum",
    contacts: "contacts",
    present: "present",
    formation: "formation",
    languages: "languages",
    knowledges: "knowledges",
    "professional experience": "Professional experience",
    projects: "projects",
    portuguese: "Portuguese",
    english: "English",
    native: "Native",
    advanced: "Advanced",
    "lang.switch": "Switch language to",
    "nav.label": "Main navigation",
    "notFound.title": "Page not found",
    "notFound.text": "The page you are looking for does not exist.",
    "notFound.back": "Back to the curriculum",
  },
} as const satisfies Record<Lang, Record<string, string>>

export type UIKey = keyof (typeof ui)["pt-br"]
