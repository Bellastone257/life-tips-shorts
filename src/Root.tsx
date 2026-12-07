import React from 'react';
import {Composition} from 'remotion';
import {FPS, LessonVideo, lessonFrames} from './lesson/LessonVideo';
import type {Lesson} from './lesson/types';
import sample from '../lessons/2026-12-08.json';

export const Root: React.FC = () => (
  <Composition
    id="Lesson"
    component={LessonVideo as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={300}
    defaultProps={{lesson: sample as unknown as Lesson}}
    calculateMetadata={({props}) => ({durationInFrames: lessonFrames((props as {lesson: Lesson}).lesson)})}
  />
);
