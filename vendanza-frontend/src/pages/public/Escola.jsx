import '../../../css/escola.css';
import PublicHeader from '../../components/layout/PublicHeader';
import PublicFooter from '../../components/layout/PublicFooter';

export default function Escola() {
  return (
    <div className="page-escola">
      <PublicHeader />
      <section className="page-banner">
        <div className="container">
          <h1>
            OUR <span className="gold">HISTORY</span>
          </h1>
        </div>
      </section>

      <main className="content-section">
        <div className="container grid-content">
          <div className="text-main">
            <h2>ENT'ART</h2>
            <p>
              A Ent'Art - The dance school has been in existence for over 14 years, during which time it has established a track record of excellence and merit, both nationally and internationally.
            </p>
            <p>
              The institution from Braga has been awarded the municipal medal of merit and has received over 900 distinctions, including those from major global competitions (such as the Youth America Grand Prix, TanzOlymp, European Grand Prix, Roseta Mauri International Dance Prize, Dance World Cup, All Dance, and the Global Dance Open, among others). It has also secured numerous scholarships for students to attend some of the world’s most prestigious dance schools, including the Basel Theater Ballet School, Zurich Dance Academy, Royal Ballet School, Paris Opera Ballet School, Staatliche Ballettschule Berlin, and the English National Ballet School, among others.
            </p>
            <p>
              Focused on dance education, Ent'Art welcomes students from the age of two and a half and offers classes in a wide variety of styles. In addition to a recreational approach, Ent'Artes also provides the option of a program geared toward intensive dance training.
            </p>
            <p>
              Beyond instruction, Ent'Art — School of Dance — has created several other projects, such as the
              Ent'Art Platform, the Motus Dance Project, Soma das Artes, and Ent'Art Studio Training,
              which approach dance in a more comprehensive and professional-oriented manner.
            </p>
          </div>

          <aside className="side-info">
            <div className="info-block">
              <h3>Our values</h3>
              <ul className="gold-list">
                <li>Professionalism</li>
                <li>Excellence</li>
                <li>Rigor</li>
                <li>Respect</li>
                <li>Quality</li>
              </ul>
            </div>
            <div className="info-block">
              <h3>Our mission</h3>
              <p>
                To provide dance training of a high standard and excellence. To raise public awareness of dance and, throughout our journey, contribute to cultural appreciation and enrichment.
              </p>
            </div>
            <div className="info-block">
              <h3>Our vision</h3>
              <p>To be a reference institution, at the international level, for dance education.</p>
            </div>
          </aside>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
