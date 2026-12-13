// Une lettre en Markdown : numéro, date, texte. Les tirets de césure ne sont qu'un affichage : ils n'y sont pas.
import { longDate, pad3 } from './format';
import { SEPARATOR } from './theme';
import type { Letter } from './types';

export function letterMarkdown(letter: Letter) {
  // un paragraphe = un bloc ; la ligne de séparation de Ruban devient un filet Markdown
  const body = letter.text
    .split('\n')
    .map((l) => (l.trim() === SEPARATOR ? '---' : l))
    .join('\n\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return `# Lettre ${pad3(letter.number)}\n\n*${longDate(letter.createdAt)}*\n\n${body}\n`;
}

export const markdownName = (letter: Letter) => `lettre-${pad3(letter.number)}.md`;
