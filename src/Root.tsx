import React from 'react';
import {Composition} from 'remotion';
import {FPS, LessonVideo, lessonFrames} from './lesson/LessonVideo';
import {Avatar, Banner} from './Branding';
import type {Lesson} from './lesson/types';
import {ClipVideo} from './clip/ClipVideo';
import type {ClipProps} from './clip/types';
import {AD_SECONDS, SuperstoreAd} from './superstore/SuperstoreAd';
import type {AdProps} from './superstore/SuperstoreAd';
import superstoreAds from '../campaigns/superstore/ads.json';
import {EditVideo, editFrames} from './edit/EditVideo';
import type {EditProps} from './edit/EditVideo';
import samsungAds from '../campaigns/samsung/ads.json';
import {MontageVideo, montageFrames} from './edit/MontageVideo';
import type {MontageProps} from './edit/MontageVideo';
import lifeAds from '../campaigns/life/ads.json';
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
  <Composition
    id="SuperstoreAd"
    component={SuperstoreAd as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={AD_SECONDS * 30}
    defaultProps={superstoreAds[0] as unknown as AdProps}
  />
  <Composition
    id="Edit"
    component={EditVideo as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={450}
    defaultProps={samsungAds[0] as unknown as EditProps}
    calculateMetadata={({props}) => ({durationInFrames: editFrames(props as unknown as EditProps)})}
  />
  <Composition
    id="Montage"
    component={MontageVideo as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={900}
    defaultProps={lifeAds[0] as unknown as MontageProps}
    calculateMetadata={({props}) => ({durationInFrames: montageFrames(props as unknown as MontageProps)})}
  />
  </>
);
