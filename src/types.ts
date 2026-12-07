export type Mood = 'happy' | 'curious' | 'shocked' | 'sad' | 'love' | 'sleepy' | 'determined' | 'proud';
export type Action = 'idle' | 'jump' | 'shake' | 'spin' | 'wiggle' | 'shrink' | 'zoom' | 'fall';
export type Prop = 'none' | 'snow' | 'hearts' | 'stars' | 'rain' | 'cookie' | 'zzz' | 'sparkles' | 'confetti';

export type Scene = {
  text: string;
  mood: Mood;
  action?: Action;
  prop?: Prop;
  seconds: number;
  bg?: [string, string];
};

export type Episode = {
  id: string;
  title: string;
  description: string;
  tags: string[];
  bg: [string, string];
  scenes: Scene[];
};
