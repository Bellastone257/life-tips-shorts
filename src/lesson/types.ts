import type {PMood} from './Lia';

/** One video = a list of beats played in order. */
export type Beat =
  | {type: 'hook'; text: string; seconds: number}
  // A question card. `correct` = index of the right answer (omit for "which one are you?")
  | {type: 'question'; label?: string; question: string; answers: string[]; correct?: number; seconds: number}
  | {type: 'countdown'} // always 3 seconds: "pause & guess!"
  | {type: 'reveal'; seconds: number} // highlights the correct answer of the previous question
  | {type: 'say'; text: string; mood?: PMood; icon?: string; seconds: number}
  | {type: 'timer'; text: string; seconds: number} // "try this right now" with a visible timer
  | {type: 'outro'; text: string; seconds: number};

export type Lesson = {
  id: string; // e.g. "2026-12-08"
  format: 'quiz' | 'myth' | 'which' | 'try';
  title: string; // YouTube title, < 100 chars
  description: string; // includes sources
  tags: string[];
  sources: {name: string; url: string}[];
  theme?: [string, string]; // background gradient
  beats: Beat[];
};
