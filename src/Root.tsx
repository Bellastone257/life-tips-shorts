import React from 'react';
import {Composition} from 'remotion';
import {EpisodeVideo} from './Episode';
import type {Episode} from './types';
import sample from '../episodes/001.json';

const FPS = 30;

export const Root: React.FC = () => (
  <Composition
    id="Episode"
    component={EpisodeVideo as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={300}
    defaultProps={{episode: sample as Episode}}
    calculateMetadata={({props}) => {
      const ep = (props as {episode: Episode}).episode;
      const total = ep.scenes.reduce((n, s) => n + Math.round(s.seconds * FPS), 0);
      return {durationInFrames: total};
    }}
  />
);
