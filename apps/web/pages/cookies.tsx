import LegalPage from "../components/LegalPage";
import { legalStaticProps } from "../lib/legal";
import { cookies } from "../lib/legal/pages/cookies";

export const getStaticProps = legalStaticProps(cookies);

export default LegalPage;
