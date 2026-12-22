export { RunDetail } from './components/RunDetail';
export { RunList } from './components/RunList';

export interface RunsSearch {
  project?: string;
  /** The suite to offer first. */
  suite?: string;
  /** The run to show instead of the list. */
  run?: string;
}
