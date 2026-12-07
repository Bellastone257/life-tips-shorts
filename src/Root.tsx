import React from 'react';
import {Composition} from 'remotion';
import {FPS, LessonVideo, lessonFrames} from './lesson/LessonVideo';
import {Avatar, Banner, LiaSticker} from './Branding';
import {Compilation, compilationFrames} from './Compilation';
import type {CompilationProps} from './Compilation';
import type {Lesson} from './lesson/types';
import sample from '../lessons/2026-12-08.json';
import {CLIP_FPS, ClipVideo, clipFrames} from './clip/ClipVideo';
import type {ClipProps} from './clip/ClipVideo';

export const Root: React.FC = () => (
  <>
  <Composition
    id="Compilation"
    component={Compilation as unknown as React.FC<Record<string, unknown>>}
    width={1920}
    height={1080}
    fps={FPS}
    durationInFrames={300}
    defaultProps={{title: '3 Psychology Tricks', lessons: [sample, sample, sample]} as unknown as Record<string, unknown>}
    calculateMetadata={({props}) => ({durationInFrames: compilationFrames(props as unknown as CompilationProps)})}
  />
  <Composition id="LiaSticker" component={LiaSticker as unknown as React.FC<Record<string, unknown>>} width={640} height={1000} fps={30} durationInFrames={1} defaultProps={{mood: 'happy'}} />
  <Composition id="Avatar" component={Avatar} width={800} height={800} fps={30} durationInFrames={1} />
  <Composition id="Banner" component={Banner} width={2560} height={1440} fps={30} durationInFrames={1} />
  <Composition
    id="Clip"
    component={ClipVideo as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={CLIP_FPS}
    durationInFrames={450}
    defaultProps={{src: '_footage/test.mp4', startSec: 0, endSec: 15, hook: 'Wait for the UNFOLD 👀', words: [], accent: '#B39DFF', fit: 'blur', hookSeconds: 3} as unknown as Record<string, unknown>}
    calculateMetadata={({props}) => ({durationInFrames: clipFrames(props as unknown as ClipProps)})}
  />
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
  </>
);
