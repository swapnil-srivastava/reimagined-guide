import LegalPage from "../components/LegalPage";
import { legalStaticProps } from "../lib/legal";
import { refunds } from "../lib/legal/pages/refunds";

export const getStaticProps = legalStaticProps(refunds);

export default LegalPage;
