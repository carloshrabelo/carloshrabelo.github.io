/** "Skills" section: groups shown in order, items as plain text. */
export const skillGroups: {
  title: { pt: string; en: string }
  items: { pt: string; en?: string }[]
}[] = [
  {
    title: { pt: "Front-end", en: "Front-end" },
    items: [
      { pt: "React" },
      { pt: "TypeScript" },
      { pt: "Next.js" },
      { pt: "Vue" },
      { pt: "CSS-in-JS" },
      { pt: "Tailwind CSS" },
      { pt: "Design systems" },
      { pt: "Acessibilidade", en: "Accessibility" },
      { pt: "Performance" },
      { pt: "Mobile first" },
    ],
  },
  {
    title: { pt: "Testes e qualidade", en: "Testing and quality" },
    items: [
      { pt: "Vitest" },
      { pt: "Jest" },
      { pt: "Testing Library" },
      { pt: "Cypress" },
      { pt: "Playwright" },
      { pt: "Storybook" },
      { pt: "Chromatic" },
      { pt: "TDD" },
      { pt: "Clean Code" },
    ],
  },
  {
    title: { pt: "Desenvolvimento com IA", en: "AI-assisted development" },
    items: [{ pt: "Claude" }, { pt: "Claude Code" }],
  },
  {
    title: { pt: "Entrega", en: "Delivery" },
    items: [
      { pt: "Entrega contínua", en: "Continuous delivery" },
      { pt: "GitLab CI" },
      { pt: "GitHub Actions" },
      { pt: "Git" },
      { pt: "Node.js" },
      { pt: "Agile (Scrum, Kanban)" },
    ],
  },
]
