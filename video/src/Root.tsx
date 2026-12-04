import { Composition } from 'remotion';
import { DURATION, FPS } from './script';
import { Submission, type SubmissionProps } from './Submission';

const defaults: SubmissionProps = {
  publicUrl: '',
  repoUrl: 'github.com/aloaguilar20/idea-graveyard',
  voice: '',
};

export const Root: React.FC = () => (
  <Composition id="Submission" component={Submission} fps={FPS} width={1920} height={1080} durationInFrames={DURATION * FPS} defaultProps={defaults} />
);
