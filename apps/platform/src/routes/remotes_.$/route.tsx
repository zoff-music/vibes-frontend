import { RemoteErrorView } from '../../components/remote/RemoteErrorView';

export { clientLoader } from '../$/clientLoader';
export { loader } from '../$/loader';
export { notFoundMeta as meta } from '../$/meta';

export default function RemoteNotFound() {
  return (
    <RemoteErrorView
      title="Remote page not found"
      message="Check the link or pair your device again."
    />
  );
}
