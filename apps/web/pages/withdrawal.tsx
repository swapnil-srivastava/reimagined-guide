import LegalPage from "../components/LegalPage";
import { legalStaticProps } from "../lib/legal";
import { withdrawal } from "../lib/legal/pages/withdrawal";

export const getStaticProps = legalStaticProps(withdrawal);

export default LegalPage;
