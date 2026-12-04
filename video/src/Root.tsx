import { Composition, Still } from 'remotion';
import { FPS, TOTAL } from './script';
import { Submission, type SubmissionProps } from './Submission';
import { Thumbnail } from './Thumbnail';
import { Cover } from './Cover';
import { DevpostCover } from './DevpostCover';

const defaults: SubmissionProps = {
  publicUrl: 'idea-graveyard.aiagencycr.workers.dev',
  repoUrl: 'github.com/aloaguilar20/idea-graveyard',
};

export const Root: React.FC = () => (
  <>
    <Composition id="Submission" component={Submission} fps={FPS} width={1920} height={1080} durationInFrames={TOTAL} defaultProps={defaults} />
    <Still id="Thumbnail" component={Thumbnail} width={1920} height={1080} />
    <Still id="Cover" component={Cover} width={1920} height={1080} />
    <Still id="DevpostCover" component={DevpostCover} width={1950} height={1300} />
  </>
);
