import Link from 'next/link';
import { FormattedMessage } from 'react-intl';
import type { NextPage } from 'next';
import ExternalMedia from '../components/ExternalMedia';

const Custom404: NextPage = () => {
  return (
    <main className='font-poppins bg-blog-white dark:bg-fun-blue-500 min-h-screen text-blog-black dark:text-blog-white flex flex-col gap-y-10 items-center justify-center'>
      <h1>
        <FormattedMessage
          id="404-page-not-found"
          description="404 page not found message"
          defaultMessage="404 - That page does not seem to exist..."
        />
      </h1>
      <ExternalMedia provider="Giphy" className="w-full max-w-[480px] aspect-[4/3] overflow-hidden">
        <iframe
          src="https://giphy.com/embed/l2JehQ2GitHGdVG9y"
          title="404 animation"
          className="w-full h-full"
          frameBorder="0"
          allowFullScreen
        ></iframe>
      </ExternalMedia>
      <Link href="/" legacyBehavior>
        <button className="
        bg-hit-pink-500 text-blog-black
        rounded-lg px-4 py-2 m-2
        transition-filter duration-500 hover:filter hover:brightness-125 
        focus:outline-none focus:ring-2 
        focus:ring-fun-blue-400 
        focus:ring-offset-2 text-sm
        font-semibold">
          <FormattedMessage
            id="404-go-home"
            description="Go home button"
            defaultMessage="Go home"
          />
        </button>
      </Link>
    </main>
  );
};

export default Custom404;