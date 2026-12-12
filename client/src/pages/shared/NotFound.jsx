import { Link } from 'react-router-dom';
import { LogoMark } from '../../components/Logo.jsx';

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-soft p-6 text-center">
      <div>
        <LogoMark className="mx-auto size-12" />
        <h1 className="mt-4 text-2xl font-bold">This page does not exist</h1>
        <Link to="/" className="mt-4 inline-block font-medium text-royal underline">Back to Mindora</Link>
      </div>
    </div>
  );
}
