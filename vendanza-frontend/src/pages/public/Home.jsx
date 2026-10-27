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
        heroSubtitle="Escola de Dança de Braga"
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
