import LegalPage from "../components/LegalPage";
import { legalStaticProps } from "../lib/legal";
import { privacy } from "../lib/legal/pages/privacy";

export const getStaticProps = legalStaticProps(privacy);

export default LegalPage;
