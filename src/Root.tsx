import React from 'react';
import {Composition} from 'remotion';
import {FPS, LessonVideo, lessonFrames} from './lesson/LessonVideo';
import {Avatar, Banner} from './Branding';
import type {Lesson} from './lesson/types';
import {ClipVideo} from './clip/ClipVideo';
import type {ClipProps} from './clip/types';
import sample from '../lessons/2026-12-08.json';

export const Root: React.FC = () => (
  <>
  <Composition id="Avatar" component={Avatar} width={800} height={800} fps={30} durationInFrames={1} />
  <Composition id="Banner" component={Banner} width={2560} height={1440} fps={30} durationInFrames={1} />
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
  <Composition
    id="Clip"
    component={ClipVideo as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={300}
    defaultProps={{src: '', durationMs: 10000, srcWidth: 1920, srcHeight: 1080, hook: '', words: []} as ClipProps}
    calculateMetadata={({props}) => ({durationInFrames: Math.max(1, Math.round(((props as ClipProps).durationMs / 1000) * 30))})}
  />
  </>
);
