import LegalPage from "../components/LegalPage";
import { legalStaticProps } from "../lib/legal";
import { credits } from "../lib/legal/pages/credits";

export const getStaticProps = legalStaticProps(credits);

export default LegalPage;
