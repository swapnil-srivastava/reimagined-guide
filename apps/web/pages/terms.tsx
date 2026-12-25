import LegalPage from "../components/LegalPage";
import { legalStaticProps } from "../lib/legal";
import { terms } from "../lib/legal/pages/terms";

export const getStaticProps = legalStaticProps(terms);

export default LegalPage;
