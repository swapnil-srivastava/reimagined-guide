import LegalPage from "../components/LegalPage";
import { legalStaticProps } from "../lib/legal";
import { impressum } from "../lib/legal/pages/impressum";

export const getStaticProps = legalStaticProps(impressum);

export default LegalPage;
