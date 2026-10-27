import PublicHeader from '../../components/layout/PublicHeader';
import PublicFooter from '../../components/layout/PublicFooter';

export default function Home() {
  return (
    <>
      <PublicHeader
        hero
        heroTitle={
          <>
            WHERE ART WINS <span className="gold">MOVEMENT</span>
          </>
        }
        heroSubtitle="Dance School in Braga"
      >
        <div className="btns">
          <button type="button" className="btn-gold">
            VIEW SCHEDULE
          </button>
        </div>
      </PublicHeader>
      <PublicFooter />
    </>
  );
}
