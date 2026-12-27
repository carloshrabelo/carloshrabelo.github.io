import type { IconName } from "../components/icons"

export const profile = {
  name: "Carlos Henrique Rabelo de Oliveira",
  shortName: "Carlos Henrique",
  jobTitle: "Front-End Engineer",
  phone: "351934905492",
  phoneLabel: "+351 934 905 492",
  email: "carloshrabelo@hotmail.com",
  github: "carloshrabelo",
  linkedin: "carloshrabelo",
} as const

export const whatsappUrl = `https://api.whatsapp.com/send?phone=${profile.phone}`
export const githubUrl = `https://github.com/${profile.github}/`
export const linkedinUrl = `https://www.linkedin.com/in/${profile.linkedin}/`

/** Icons in the sidebar "Social" widget, in display order. */
export const social: { label: string; href: string; icon: IconName }[] = [
  {
    label: "Facebook",
    href: "https://www.facebook.com/carloshrabeloo",
    icon: "facebook",
  },
  { label: "LinkedIn", href: linkedinUrl, icon: "linkedinIn" },
  { label: "Skype", href: "skype:live:carloshrabelo?chat", icon: "skype" },
  { label: "GitHub", href: githubUrl, icon: "githubAlt" },
  { label: "WhatsApp", href: whatsappUrl, icon: "whatsapp" },
]

/** Spoken languages, value = progress bar percentage. */
export const spokenLanguages = [
  { name: "portuguese", level: "native", value: 100 },
  { name: "english", level: "advanced", value: 85 },
] as const
