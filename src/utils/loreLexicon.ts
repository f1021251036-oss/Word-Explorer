import type { VocabularyItem } from '../data/vocabCatalog';

export interface StorySegment {
  text: string;
  vocab: VocabularyItem | null;
  trailingPossessive?: string;
}

const WORD_TOKEN_REGEX = /([A-Za-z]+(?:'[A-Za-z]+)?)/g;

export function buildLexiconWordMap(vocabulary: VocabularyItem[]): Map<string, VocabularyItem> {
  const map = new Map<string, VocabularyItem>();
  for (const item of vocabulary) {
    const key = item.word.trim().toLowerCase();
    if (key && !map.has(key)) {
      map.set(key, item);
    }
  }
  return map;
}

function getBaseCandidates(lowerWord: string): string[] {
  const candidates: string[] = [lowerWord];

  if (lowerWord.length >= 4 && lowerWord.endsWith('s') && !lowerWord.endsWith('ss')) {
    candidates.push(lowerWord.slice(0, -1));
  }

  if (lowerWord.length >= 4 && lowerWord.endsWith('es')) {
    candidates.push(lowerWord.slice(0, -2));
  }

  if (lowerWord.length >= 5 && lowerWord.endsWith('ies')) {
    candidates.push(`${lowerWord.slice(0, -3)}y`);
  }

  if (lowerWord.length >= 5 && lowerWord.endsWith('ves')) {
    candidates.push(`${lowerWord.slice(0, -3)}f`);
    candidates.push(`${lowerWord.slice(0, -3)}fe`);
  }

  if (lowerWord.length >= 4 && lowerWord.endsWith('ed')) {
    candidates.push(lowerWord.slice(0, -2));
    candidates.push(lowerWord.slice(0, -1));
    if (lowerWord.endsWith('ied') && lowerWord.length >= 5) {
      candidates.push(`${lowerWord.slice(0, -3)}y`);
    }
    if (
      lowerWord.length >= 6 &&
      lowerWord[lowerWord.length - 3] === lowerWord[lowerWord.length - 4]
    ) {
      candidates.push(lowerWord.slice(0, -3));
    }
  }

  if (lowerWord.length >= 5 && lowerWord.endsWith('ing')) {
    candidates.push(lowerWord.slice(0, -3));
    candidates.push(`${lowerWord.slice(0, -3)}e`);
    if (
      lowerWord.length >= 7 &&
      lowerWord[lowerWord.length - 4] === lowerWord[lowerWord.length - 5]
    ) {
      candidates.push(lowerWord.slice(0, -4));
    }
  }

  return candidates;
}

export function matchLexiconWord(
  word: string,
  lexiconMap: Map<string, VocabularyItem>
): VocabularyItem | null {
  const lower = word.toLowerCase();
  for (const candidate of getBaseCandidates(lower)) {
    const found = lexiconMap.get(candidate);
    if (found) return found;
  }
  return null;
}

export function tokenizeParagraphWithLexicon(
  paragraph: string,
  lexiconMap: Map<string, VocabularyItem>
): StorySegment[] {
  const segments: StorySegment[] = [];
  let lastIndex = 0;
  WORD_TOKEN_REGEX.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = WORD_TOKEN_REGEX.exec(paragraph)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        text: paragraph.slice(lastIndex, match.index),
        vocab: null,
      });
    }

    const token = match[0];
    if (/^.+['’]s$/i.test(token)) {
      const root = token.slice(0, -2);
      const possessive = token.slice(-2);
      const matched = matchLexiconWord(root, lexiconMap);
      segments.push({
        text: root,
        vocab: matched,
        trailingPossessive: possessive,
      });
    } else {
      const matched = matchLexiconWord(token, lexiconMap);
      segments.push({
        text: token,
        vocab: matched,
      });
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < paragraph.length) {
    segments.push({
      text: paragraph.slice(lastIndex),
      vocab: null,
    });
  }

  return segments;
}
