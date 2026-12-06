'use client';
// Bold's two restaurant projects, shown at the top of the Concepts tab:
// AZIKAN (Asian street food restaurant, Paris 13e, LUVLAB concept 2023–24) and
// KAHN Street Food (Mongolian street food truck, new concept, Dec 2026, working name).
import { useCallback, useState } from 'react';
import { useLocale } from 'next-intl';
import { ProductPreview, ProductViewer3D } from '@/components/products3d/ProductViewer';

type L = 'fr' | 'en';
const T = {
  fr: {
    title: 'Projets',
    azikan: {
      name: 'AZIKAN',
      kicker: 'Asian Street Food · Paris 13e',
      status: 'Concept complet · 2023–2024',
      lead: 'Une cuisine-jardin urbaine qui aime la street food d’Asie : Thaïlande, Japon, Inde, Chine, Corée, Vietnam, Indonésie, Malaisie, Taïwan. Bon, abordable et écologique.',
      facts: [
        ['Lieu', 'Paris Rive Gauche, 13e, à une minute de la Bibliothèque François-Mitterrand'],
        ['Surface', '167 m² : salle 109 m², seconde salle 33 m², cuisine 12 m²'],
        ['Places', '98 : 84 chaises et 14 tabourets de bar'],
        ['Cuisine', 'Les grands classiques de rue — ramen, pho, pad thaï, bao, bibimbap, banh mi, laksa — et des plats du jour'],
        ['Jardin', 'Herbes et micro-pousses cultivées sur place, sur murs végétaux et sur les toits voisins'],
        ['Matériaux', 'Acier, cuivre, béton, pierre, bois, bambou, argile, verre, corde de chanvre. Zéro peinture : gravure et embossage'],
        ['Expérience', 'Menus, proverbes et art projetés sur verre dépoli ; écrans recyclés ; lampes solaires ; « repas suspendu »'],
      ],
      source: 'Étude de volume, modèle SketchUp et rendus : LUVLAB, décembre 2023.',
    },
    kahn: {
      name: 'KAHN Street Food',
      kicker: 'Food truck mongol · nom de travail',
      status: 'Nouveau concept · décembre 2026',
      lead: 'La street food de la steppe, servie depuis un camion dont le toit est une couronne de yourte. La petite sœur mobile d’AZIKAN : même exigence, même zéro déchet, cuisine mongole.',
      facts: [
        ['Carte', 'Khuushuur (chaussons frits à la viande), buuz (raviolis vapeur), tsuivan (nouilles sautées), bansh en bouillon, thé au lait suutei tsai, aaruul en grignotage'],
        ['Version Paris', 'Bœuf et agneau français, option végétale (champignons, chou, pommes de terre), borts (viande séchée) revisité'],
        ['Camion', 'Fourgon de 5,8 m : toit en dôme de feutre avec anneau toono rouge, porte de yourte peinte à l’arrière, large comptoir côté trottoir sous auvent'],
        ['Cuisine à bord', 'Friteuse pour khuushuur, vapeur à étages pour buuz, wok, marmite à thé ; tout électrique, branché ou sur batterie'],
        ['Couleurs', 'Feutre blanc, rouge des portes mongoles, bleu ciel éternel, or Bold ; motif du nœud ulzii'],
        ['Où', 'Marchés et quais de Paris, Rive Gauche autour d’AZIKAN, festivals et événements privés'],
        ['Valeurs', 'Emballages recyclés, gravés et non imprimés ; vaisselle consignée ; carte courte, prix justes'],
      ],
      source: 'Concept proposé par LUVLAB à partir du concept AZIKAN. Le nom est provisoire.',
    },
    view3d: 'Camion en 3D',
  },
  en: {
    title: 'Projects',
    azikan: {
      name: 'AZIKAN',
      kicker: 'Asian Street Food · Paris 13e',
      status: 'Full concept · 2023–2024',
      lead: 'An urban garden kitchen that loves Asian street food: Thailand, Japan, India, China, Korea, Vietnam, Indonesia, Malaysia, Taiwan. Good, affordable and ecological.',
      facts: [
        ['Place', 'Paris Rive Gauche, 13th arrondissement, a minute from the Bibliothèque François-Mitterrand'],
        ['Size', '167 m²: main room 109 m², second room 33 m², kitchen 12 m²'],
        ['Seats', '98: 84 chairs and 14 bar stools'],
        ['Food', 'The great street classics — ramen, pho, pad thai, bao, bibimbap, banh mi, laksa — plus daily specials'],
        ['Garden', 'Herbs and micro-greens grown on site, on green walls and on nearby roofs'],
        ['Materials', 'Steel, copper, concrete, stone, wood, bamboo, clay, glass, hemp rope. Zero paint: engraving and embossing'],
        ['Experience', 'Menus, proverbs and art projected on frosted glass; recycled screens; solar lamps; a pay-it-forward meal'],
      ],
      source: 'Volume study, SketchUp model and renders: LUVLAB, December 2023.',
    },
    kahn: {
      name: 'KAHN Street Food',
      kicker: 'Mongolian food truck · working name',
      status: 'New concept · December 2026',
      lead: 'Street food from the steppe, served from a truck whose roof is a ger crown. AZIKAN’s little mobile sister: the same standards, the same zero waste, Mongolian food.',
      facts: [
        ['Menu', 'Khuushuur (fried meat pastries), buuz (steamed dumplings), tsuivan (stir-fried noodles), bansh in broth, suutei tsai milk tea, aaruul to snack'],
        ['Paris version', 'French beef and lamb, a plant option (mushroom, cabbage, potato), borts dried meat reworked'],
        ['Truck', '5.8 m step van: felt dome roof with a red toono ring, painted ger door at the back, wide kerb-side counter under an awning'],
        ['Kitchen on board', 'Fryer for khuushuur, stacked steamer for buuz, wok, tea pot; all electric, mains or battery'],
        ['Colours', 'White felt, the red of Mongolian doors, eternal-sky blue, Bold gold; the ulzii knot pattern'],
        ['Where', 'Paris markets and quays, Rive Gauche around AZIKAN, festivals and private events'],
        ['Values', 'Recycled packaging, engraved not printed; deposit tableware; short menu, fair prices'],
      ],
      source: 'Concept proposed by LUVLAB, built on the AZIKAN concept. The name is a working name.',
    },
    view3d: 'Truck in 3D',
  },
} as const;

function Facts({ rows }: { rows: readonly (readonly [string, string])[] }) {
  return (
    <dl className="grid gap-3">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[7rem_1fr] gap-3 text-sm">
          <dt className="text-bold-gold text-[11px] uppercase tracking-wider pt-0.5">{k}</dt>
          <dd className="text-bold-muted leading-relaxed">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function ProjectsShowcase() {
  const locale = useLocale();
  const t = T[(locale === 'fr' ? 'fr' : 'en') as L];
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <section className="space-y-6" aria-labelledby="projects-title">
      <h3 id="projects-title" className="text-bold-light font-semibold text-sm uppercase tracking-wider">{t.title}</h3>
      <div className="grid lg:grid-cols-2 gap-5">
        {([t.azikan, t.kahn] as const).map((p, i) => (
          <article key={p.name} className="bold-card rounded-sm p-7 flex flex-col gap-5">
            <div>
              <p className="text-bold-gold text-[11px] uppercase tracking-wider">{p.kicker}</p>
              <h4 className="text-bold-light text-2xl font-bold mt-1">{p.name}</h4>
              <p className="text-bold-muted text-[11px] uppercase tracking-wider mt-1">{p.status}</p>
            </div>
            {i === 1 && <ProductPreview name="KAHN Street Food" onOpen={() => setOpen(true)} />}
            <p className="text-bold-light text-sm leading-relaxed">{p.lead}</p>
            <Facts rows={p.facts} />
            <p className="text-bold-muted text-[11px] italic opacity-70">{p.source}</p>
          </article>
        ))}
      </div>
      {open && <ProductViewer3D name="KAHN Street Food" onClose={close} />}
    </section>
  );
}
