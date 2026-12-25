import { Cookie } from 'next/font/google';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMugHot } from '@fortawesome/free-solid-svg-icons';

const cookie = Cookie({ weight: '400', subsets: ['latin'], preload: false });

// Drawn here instead of loaded from buymeacoffee.com, so visiting a page
// sends nothing to them. The link only opens on a click.
const BuyMeCoffee = () => (
  <div className="fixed bottom-4 right-4 z-30">
    <a
      title="Buy me a coffee"
      href="https://www.buymeacoffee.com/swapnilsrivastava"
      target="_blank"
      rel="noopener noreferrer"
      className={`${cookie.className} flex h-10 items-center gap-2 whitespace-nowrap rounded-full border-2 border-white bg-[#003e75] px-3 text-[20px] leading-none text-[#FBFBFB] shadow-lg transition-all transform hover:scale-105 hover:rotate-2 hover:shadow-xl`}
    >
      <FontAwesomeIcon icon={faMugHot} className="text-base text-[#FFDD00]" />
      Buy me a coffee
    </a>
  </div>
);

export default BuyMeCoffee;
