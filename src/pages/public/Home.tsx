import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Link as RouterLink } from "react-router-dom";
import { useDesarrollosPublicados } from "@/features/desarrollo/hooks/useDesarrollo";
import { ordenarPorDisponibilidad } from "@/features/desarrollo/utils/ordenarPorDisponibilidad";
import type { Desarrollo } from "@/features/desarrollo/schemas/desarrollo.schema";
import { useHeroSlides } from "@/features/hero/hooks/useHeroSlides";
import { useReveal } from "@/shared/hooks/useReveal";
import { useOnScroll, useParallax } from "@/shared/hooks/useScrollFx";
import { LogoAmanecer } from "@/components/LogoAmanecer";
import { BotonExplorar } from "@/components/BotonExplorar";
import { mediaUrl } from "@/shared/utils/mediaUrl";
import {
  alFallarUsarOriginal,
  imagenOptima,
  useImagenOptima,
} from "@/shared/utils/imagenOptima";
import { sinGuiones } from "@/shared/utils/sinGuiones";
import { guardarOrigenClic } from "@/shared/utils/desarrolloUi";
import { useSlidesCargadas } from "@/shared/hooks/useSlidesCargadas";
import { ROUTES } from "@/shared/router/routes";
import { WHATSAPP_URL } from "@/shared/utils/whatsapp";
import { MetricasDestacadas } from "@/components/MetricasDestacadas";
import { QuickLeadForm } from "@/components/QuickLeadForm";
import { TituloEscrito } from "@/components/TituloEscrito";
import { ContactoForm } from "@/features/contacto/components/ContactoForm";
import { BrokerForm } from "@/features/broker/components/BrokerForm";

const NOSOTROS_STATS = [
  { to: 25, prefix: "+", label: "Años de empresa" },
  { to: 40000, prefix: "+", miles: true, label: "M² construidos" },
  { to: 400, prefix: "+", label: "Unidades vendidas" },
  { to: 14, suffix: "", label: "Desarrollos" },
];

const CTA_QUICK_STATS = [
  { to: 25, suffix: "", label: "Años de trayectoria" },
  { to: 40, prefix: "+", suffix: "k", label: "M² construidos" },
  { to: 14, suffix: "", label: "Desarrollos" },
];

const BROKER_BENEFICIOS = [
  {
    icono: "$",
    titulo: "Comisiones competitivas",
    desc: "Esquemas claros y pagos puntuales en USD.",
  },
  {
    icono: "◫",
    titulo: "Material comercial exclusivo",
    desc: "Fichas técnicas, renders, planos y videos de cada desarrollo.",
  },
  {
    icono: "◎",
    titulo: "Asesor dedicado",
    desc: "Un punto de contacto comercial para gestionar todas tus operaciones.",
  },
  {
    icono: "★",
    titulo: "Acceso prioritario a lanzamientos",
    desc: "Primeros en conocer y reservar unidades en preventa.",
  },
];

const WHATSAPP_HREF = WHATSAPP_URL;

/**
 * Contenedor de bloque. Los textos NO se animan (criterio de diseño: solo se mueven las
 * palabras que son links); `anim` activa la entrada al scrollear para tarjetas/imágenes.
 */
function Reveal({
  children,
  className = "",
  delay = 0,
  anim = false,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  anim?: boolean;
  as?: "div" | "p" | "span";
}) {
  const { ref, visible } = useReveal<HTMLDivElement>();
  return (
    <Tag
      ref={ref as never}
      className={`rd-rv ${anim ? "rd-anim" : ""} ${visible ? "in" : ""} ${className}`}
      style={{ "--d": `${delay}s` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}

const PALABRAS = [
  "Diferente",
  "Exclusivo",
  "Único",
  "Excepcional",
  "Sofisticado",
  "Elegante",
  "Moderno",
  "Innovador",
  "Inspirador",
  "Vanguardista",
  "Distinguido",
  "Auténtico",
];

/** Palabra del hero que va cambiando (excepción pedida a "solo se animan los links"). */
function useRotatingWord() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(
      () => setIndex((i) => (i + 1) % PALABRAS.length),
      2600,
    );
    return () => clearInterval(id);
  }, []);
  return index;
}

/** Índice que avanza cada `ms` (carruseles de fondo del hero y de la banda final). */
function useSlideshow(total: number, ms = 5000) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (total < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % total), ms);
    return () => clearInterval(id);
  }, [total, ms]);
  return total > 0 ? index % total : 0;
}

/** Diapositiva de fondo (hero y banda): foto optimizada a 1920px, o la original si falla. */
function FondoSlide({
  src,
  className,
  cargar,
}: {
  src: string;
  className: string;
  cargar: boolean;
}) {
  const url = useImagenOptima(cargar ? src : undefined, 1920);
  return (
    <div
      className={className}
      style={url ? { backgroundImage: `url("${url}")` } : undefined}
    />
  );
}

function Portada({ d, className = "" }: { d: Desarrollo; className?: string }) {
  const src = mediaUrl(d.imagenPortadaUrl);
  if (src) {
    // Versión achicada al tamaño en pantalla (la original pesa hasta ~20MB).
    const optima = imagenOptima(src, 1080);
    const srcSet =
      optima !== src
        ? `${imagenOptima(src, 640)} 640w, ${optima} 1080w, ${imagenOptima(src, 1920)} 1920w`
        : undefined;
    return (
      <img
        className={className}
        src={optima}
        srcSet={srcSet}
        sizes="(max-width: 768px) 92vw, (max-width: 1200px) 60vw, 1100px"
        alt={`${d.nombre.trim()} — ${d.direccion.trim()}, ${d.zona.trim()}`}
        loading="lazy"
        decoding="async"
        onError={alFallarUsarOriginal(src)}
      />
    );
  }
  return <div className={`rd-ph ${className}`} />;
}

/**
 * "En pozo": las tarjetas se apilan una delante de la otra mientras se scrollea (cada una
 * queda fija un poco más abajo que la anterior). La que va quedando atrás se inclina hacia
 * el fondo y se achica, como una rueda que gira. Sin efecto con prefers-reduced-motion.
 */
function EnPozo({ items }: { items: Desarrollo[] }) {
  const listaRef = useRef<HTMLDivElement | null>(null);
  useOnScroll(() => {
    const lista = listaRef.current;
    if (!lista || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const filas = Array.from(
      lista.querySelectorAll<HTMLElement>(".rd-stack-item"),
    );
    filas.forEach((fila, i) => {
      const card = fila.firstElementChild as HTMLElement | null;
      if (!card) return;
      // Cuánto la tapan las que vienen detrás: 0 = nada, 1 = la siguiente ya está encima.
      let tapada = 0;
      for (let j = i + 1; j < filas.length; j++) {
        const alto = fila.offsetHeight;
        const p =
          (fila.getBoundingClientRect().top +
            alto -
            filas[j].getBoundingClientRect().top) /
          alto;
        tapada += Math.min(Math.max(p, 0), 1);
      }
      card.style.transform = `perspective(1600px) rotateX(${(tapada * 9).toFixed(2)}deg) scale(${(1 - tapada * 0.07).toFixed(3)})`;
      // Oscurecer con una capa (opacidad) y no con filter: brightness, que es caro por frame.
      card.style.setProperty("--osc", (Math.min(tapada, 1) * 0.55).toFixed(2));
    });
  });
  if (items.length === 0) return null;
  return (
    <section className="rd-stack" aria-label="Desarrollos en pozo">
      <div className="rd-wrap">
        <h3 className="rd-grp-title rd-stack-title">En pozo</h3>
        <div className="rd-stack-list" ref={listaRef}>
          {items.map((d, i) => (
            <div
              className="rd-stack-item"
              key={d.slug}
              style={{ ["--i" as string]: i }}
            >
              <RouterLink
                to={ROUTES.desarrolloDetalle(d.slug)}
                className="rd-pozo-card"
                onClick={guardarOrigenClic}
              >
                <Portada d={d} />
                <div className="rd-pozo-info">
                  <div>
                    <div className="rd-chips">
                      <span className="rd-chip">En pozo</span>
                    </div>
                    <span className="rd-zona">{d.zona}</span>
                    <h4>{sinGuiones(d.nombre, " ")}</h4>
                    <p className="rd-addr">{sinGuiones(d.direccion)}</p>
                    <span className="rd-more">Ver desarrollo →</span>
                  </div>
                  <span className="rd-go" aria-hidden="true">
                    →
                  </span>
                </div>
              </RouterLink>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Entregados({ items }: { items: Desarrollo[] }) {
  if (items.length === 0) return null;
  return (
    <section className="rd-entregados" aria-label="Desarrollos entregados">
      <div className="rd-wrap">
        <div className="rd-grp-head">
          <h3 className="rd-grp-title">Entregados</h3>
        </div>
        <div className="rd-ent-grid">
          {items.map((d, i) => (
            <Reveal key={d.slug} delay={(i % 3) * 0.12} anim>
              <RouterLink
                to={ROUTES.desarrolloDetalle(d.slug)}
                className="rd-ent-card"
                onClick={guardarOrigenClic}
              >
                <div className="rd-ent-media">
                  <Portada d={d} />
                </div>
                <div className="rd-ent-body">
                  <div>
                    <small>{d.zona}</small>
                    <h4>{sinGuiones(d.nombre, " ")}</h4>
                    <p>{sinGuiones(d.direccion)}</p>
                  </div>
                  <span className="rd-go" aria-hidden="true">
                    →
                  </span>
                </div>
              </RouterLink>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Home() {
  const { data, isLoading } = useDesarrollosPublicados();
  const { data: heroSlides } = useHeroSlides();
  const palabraIdx = useRotatingWord();
  const heroImages = (heroSlides ?? [])
    .map((s) => mediaUrl(s.archivoUrl))
    .filter((url): url is string => !!url);
  const heroSlideIndex = useSlideshow(heroImages.length);
  const heroSlideCargada = useSlidesCargadas(heroSlideIndex, heroImages.length);

  const heroParallax = useParallax<HTMLDivElement>(0.3);
  const bandaParallax = useParallax<HTMLDivElement>(0.25);

  const desarrollos = data?.content ?? [];
  const enPozo = ordenarPorDisponibilidad(
    desarrollos.filter((d) => d.estado === "en-pozo"),
  );
  const entregados = ordenarPorDisponibilidad(
    desarrollos.filter((d) => d.estado === "entregado"),
  );

  // Fotos de apoyo: las del carrusel del hero (backoffice → Web) y, si faltan, portadas.
  const portadas = desarrollos
    .map((d) => mediaUrl(d.imagenPortadaUrl))
    .filter((u): u is string => !!u);
  // La banda final va pasando por las portadas de los desarrollos (o las del hero si faltan).
  const fotosBanda = portadas.length > 0 ? portadas : heroImages;
  const bandaIndex = useSlideshow(fotosBanda.length, 4500);
  const bandaCargada = useSlidesCargadas(bandaIndex, fotosBanda.length);

  return (
    <div className="rd">
      {/* HERO */}
      <section className="rd-hero">
        <div className="rd-hero-bg" ref={heroParallax}>
          {heroImages.map((src, i) => (
            <FondoSlide
              key={src}
              src={src}
              cargar={heroSlideCargada(i)}
              className={`rd-hero-slide ${i === heroSlideIndex ? "active" : ""}`}
            />
          ))}
        </div>
        <div className="rd-wrap rd-hero-in">
          <p className="rd-eyebrow rd-hero-tag">
            Desarrolladora Inmobiliaria y Constructora
          </p>
          <h1 className="rd-hero-title">
            <span className="line">Un concepto</span>
            <span className="line">
              de vida{" "}
              <span className="rd-rotator" aria-live="polite">
                {PALABRAS.map((p, i) => (
                  <b
                    key={p}
                    className={i === palabraIdx ? "on" : ""}
                    aria-hidden={i !== palabraIdx}
                  >
                    {p}
                  </b>
                ))}
              </span>
            </span>
          </h1>
          <p className="rd-hero-desc">
            Invertí en desarrollos premium en zonas estratégicas de CABA y
            Pinamar. Más de 25 años diseñando espacios donde la vida y el futuro
            se entrelazan.
          </p>
          <div className="rd-hero-actions">
            <a href="#desarrollos" className="rd-btn">
              <span>Ver desarrollos</span>
              <span className="rd-arrow">→</span>
            </a>
            <a href="#contacto" className="rd-btn ghost">
              <span>Contacte con nosotros</span>
            </a>
          </div>
        </div>
        <BotonExplorar destino="#nosotros" />
      </section>

      {/* I. SOBRE NOSOTROS */}
      <section id="nosotros" className="rd-about">
        <div className="rd-wrap">
          {/* Título en una sola línea a todo el ancho; debajo, logo + cifras y el texto. */}
          <div className="rd-sec-head">
            <Reveal>
              <p className="rd-eyebrow">Sobre nosotros</p>
            </Reveal>
            <h2 className="rd-h2">
              Ubicaciones estratégicas. <em>Proyectos exclusivos.</em>
            </h2>
          </div>
          <div className="rd-about-grid">
            <div className="rd-about-logo">
              <LogoAmanecer />
              <div className="rd-stats">
                <MetricasDestacadas items={NOSOTROS_STATS} variant="fila" />
              </div>
            </div>
            <div className="rd-about-text">
              <Reveal as="p" delay={0.2}>
                En <strong>Solares de Donato</strong>, cada espacio cuenta una
                historia, y desde hace <strong>25 años</strong>, nuestra misión
                ha sido escribirlas con pasión y dedicación. Más que construir
                edificios, creamos hogares diseñados para enriquecer vidas,
                combinando diseño, innovación y calidad en cada detalle.
              </Reveal>
              <Reveal as="p" delay={0.25}>
                Todo comenzó con un sueño: transformar la manera en que las
                personas experimentan su hogar. Desde entonces, hemos
                desarrollado proyectos que reflejan funcionalidad, estética y un
                compromiso inquebrantable con la excelencia. Cada ladrillo que
                colocamos es un paso hacia nuestra visión de construir entornos
                donde las familias crezcan y los recuerdos más valiosos cobren
                vida.
              </Reveal>
              <Reveal delay={0.3}>
                <blockquote className="rd-quote">
                  "Acompañamos a cada cliente e inversor en cada etapa del
                  camino, ofreciendo confianza, respaldo y un enfoque humano.
                  Porque entendemos que construir es mucho más que un proceso:
                  es una oportunidad para inspirar y transformar."
                </blockquote>
              </Reveal>
              <Reveal as="p" delay={0.35}>
                En Solares de Donato, miramos al futuro con la misma pasión que
                nos trajo hasta aquí, comprometidos a seguir creando espacios
                que trasciendan generaciones y dejen una huella positiva en la
                vida de las personas.
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* II. CATÁLOGO */}
      <section id="desarrollos" className="rd-dev-intro">
        <div className="rd-wrap">
          <div>
            <Reveal>
              <p className="rd-eyebrow">Catálogo</p>
            </Reveal>
            <Reveal delay={0.1}>
              <h2 className="rd-h2">
                Nuestros <em>desarrollos</em>
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.2}>
            <a href="#contacto" className="rd-link">
              Consultar disponibilidad →
            </a>
          </Reveal>
        </div>
      </section>

      {!isLoading && (
        <>
          <EnPozo items={enPozo} />
          <Entregados items={entregados} />
        </>
      )}

      <div className="rd-cat-cta">
        <div className="rd-wrap">
          <Reveal as="p">
            Conocé nuestros desarrollos y encontrá el ideal para vos.
          </Reveal>
          <Reveal delay={0.1}>
            <a href="#ctaQuick" className="rd-btn">
              <span>Ver desarrollos disponibles</span>
              <span className="rd-arrow">→</span>
            </a>
          </Reveal>
        </div>
      </div>

      {/* ENCONTRÁ TU PROPIEDAD IDEAL */}
      <section className="rd-finder" id="ctaQuick">
        <div className="rd-wrap rd-finder-grid">
          <div>
            <Reveal>
              <p className="rd-eyebrow">Asesoramiento personalizado</p>
            </Reveal>
            <Reveal delay={0.1}>
              <h2 className="rd-h2">
                Encontrá tu <em>propiedad ideal</em>
              </h2>
            </Reveal>
            <Reveal delay={0.15}>
              <h3 className="rd-finder-sub">Encontrá tu próximo hogar</h3>
            </Reveal>
            <Reveal as="p" className="rd-muted" delay={0.2}>
              Nuestro staff de ventas te ayudará a encontrar lo que mejor se
              adapte a tu necesidad de vivienda, o inversión.
            </Reveal>
            <Reveal as="p" className="rd-muted" delay={0.25}>
              Contanos qué buscás y un asesor especializado te contactará dentro
              de las próximas 24 horas con las mejores opciones.
            </Reveal>
            <Reveal className="rd-mini-stats" delay={0.3}>
              <MetricasDestacadas items={CTA_QUICK_STATS} variant="fila" />
            </Reveal>
          </div>
          <Reveal className="rd-form-shell" delay={0.15}>
            <QuickLeadForm />
          </Reveal>
        </div>
      </section>

      {/* III. INVERTÍ CON NOSOTROS */}
      <section id="invertir" className="rd-invest">
        <div className="rd-wrap">
          <div className="rd-invest-head">
            <div>
              <Reveal>
                <p className="rd-eyebrow">Invertí con nosotros</p>
              </Reveal>
              <Reveal delay={0.1}>
                <h2 className="rd-h2">
                  Dos formas de hacer <em>crecer tu capital</em>
                </h2>
              </Reveal>
            </div>
            <Reveal as="p" className="rd-muted" delay={0.2}>
              Ofrecemos instrumentos diseñados para distintos perfiles de
              inversor: desde participaciones fraccionadas en propiedades
              premium, hasta renta fija mensual sin preocupaciones. Ambos
              respaldados por activos inmobiliarios reales.
            </Reveal>
          </div>
          <div className="rd-inv-grid">
            {[
              {
                n: "I",
                tag: "Innovador",
                titulo: "Tokenización inmobiliaria",
                desc: "La tokenización de inmuebles ha llegado al mercado argentino para revolucionar la manera de invertir en propiedades. Este modelo innovador permite que más personas participen en desarrollos inmobiliarios con montos accesibles y oportunidades diversificadas.",
                listaTitulo: "Beneficios",
                lista: [
                  "Acceso a desarrollos premium con tickets accesibles",
                  "Participación fraccionada respaldada por inmuebles reales",
                  "Diversificá tu inversión entre varios proyectos",
                  "Mayor liquidez que la compra tradicional de propiedades",
                ],
                // La plataforma de tokenización todavía no está abierta al público.
                proximamente: true,
                cta: null,
              },
              {
                n: "II",
                tag: "Solares Deals",
                titulo: "Renta fija mensual",
                desc: "Invertí y recibí renta fija sin preocupaciones. Comprá tu departamento y obtené ingresos garantizados, sin ocuparte de nada. Nosotros gestionamos el alquiler y te aseguramos una renta fija mensual, estés donde estés.",
                listaTitulo: "Cómo funciona",
                lista: [
                  "Renta mensual garantizada con contratos claros",
                  "Administración integral incluida (inquilinos, mantenimiento)",
                  "Ingresos pasivos sin trámites ni gastos imprevistos",
                  "Respaldo real de la propiedad a tu nombre",
                ],
                proximamente: false,
                cta: {
                  href: "#contacto",
                  label: "Descubrí más →",
                  externo: false,
                },
              },
            ].map((ins, i) => (
              <Reveal key={ins.n} delay={i * 0.15}>
                <article
                  className={`rd-inv-card${ins.proximamente ? " rd-inv-prox" : ""}`}
                  onMouseMove={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    e.currentTarget.style.setProperty(
                      "--mx",
                      `${e.clientX - r.left}px`,
                    );
                    e.currentTarget.style.setProperty(
                      "--my",
                      `${e.clientY - r.top}px`,
                    );
                  }}
                >
                  {ins.proximamente && (
                    <span className="rd-prox-badge">Próximamente</span>
                  )}
                  <p className="rd-eyebrow">{ins.tag}</p>
                  <h3>{ins.titulo}</h3>
                  <p className="rd-inv-desc">{ins.desc}</p>
                  <p className="rd-checks-t">{ins.listaTitulo}</p>
                  <ul className="rd-checks">
                    {ins.lista.map((li) => (
                      <li key={li}>{li}</li>
                    ))}
                  </ul>
                  {ins.cta ? (
                    <a
                      className="rd-link"
                      href={ins.cta.href}
                      {...(ins.cta.externo
                        ? { target: "_blank", rel: "noreferrer" }
                        : {})}
                    >
                      {ins.cta.label}
                    </a>
                  ) : (
                    <span className="rd-prox-cta">Próximamente</span>
                  )}
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA CON PARALLAX */}
      <section className="rd-band">
        <div className="rd-band-bg" ref={bandaParallax}>
          {fotosBanda.map((src, i) => (
            <FondoSlide
              key={src}
              src={src}
              cargar={bandaCargada(i)}
              className={`rd-band-slide ${i === bandaIndex ? "active" : ""}`}
            />
          ))}
        </div>
        <div className="rd-wrap">
          <Reveal>
            <p className="rd-eyebrow">¿Querés más información?</p>
          </Reveal>
          <TituloEscrito
            className="rd-band-title"
            tramos={[
              { texto: "Tu próxima inversión " },
              { texto: "te está esperando", destacado: true },
            ]}
          />
          <Reveal as="p" delay={0.1}>
            ¿Estás interesado en nuestros proyectos? Contactanos para obtener
            más información y resolver todas tus consultas. Nuestro equipo está
            listo para asesorarte y acompañarte en cada etapa de tu inversión
            inmobiliaria.
          </Reveal>
          <Reveal className="rd-band-ctas" delay={0.2}>
            <a href="#contacto" className="rd-btn">
              <span>Contacte con nosotros</span>
            </a>
            <a
              href={WHATSAPP_HREF}
              target="_blank"
              rel="noreferrer"
              className="rd-btn wa"
            >
              <span>WhatsApp directo</span>
            </a>
          </Reveal>
        </div>
      </section>

      {/* IV. CONTACTO — en horizontal: título e intro arriba, datos en fila y el formulario a lo ancho */}
      <section id="contacto" className="rd-contact rd-horiz">
        <div className="rd-wrap">
          <div className="rd-sec-head rd-sec-split">
            <div>
              <h2 className="rd-h2">
                Mantengamos el <em>contacto</em>
              </h2>
            </div>
            <p className="rd-muted">
              Equipo de profesionales especialistas en cada rubro, que abarca
              desde el desarrollo, arquitectura, financiación, construcción y
              postventa de emprendimientos inmobiliarios.
            </p>
          </div>
          <div className="rd-c-row">
            <a
              className="rd-c-item"
              href={WHATSAPP_HREF}
              target="_blank"
              rel="noreferrer"
            >
              <small>WhatsApp / Teléfono</small>
              <span>+54 9 11 5140 7693</span>
            </a>
            <a
              className="rd-c-item"
              href="mailto:general@solaresdedonato.com.ar"
            >
              <small>Email</small>
              <span>general@solaresdedonato.com.ar</span>
            </a>
            <div className="rd-c-item">
              <small>Dirección</small>
              <span>
                Basualdo 455, C1440 DNA, Ciudad Autónoma de Buenos Aires
              </span>
            </div>
          </div>
          <div className="rd-form-shell rd-form-ancho">
            <ContactoForm />
          </div>
        </div>
      </section>

      {/* ÁREA BROKER — en horizontal: título e intro arriba, beneficios en fila y el formulario a lo ancho */}
      <section id="brokers" className="rd-brokers rd-horiz">
        <div className="rd-wrap">
          <div className="rd-sec-head rd-sec-split">
            <div>
              <p className="rd-eyebrow">Area Broker</p>
              <h2 className="rd-h2">
                Sumate a nuestra red de <em>brokers asociados</em>
              </h2>
            </div>
            <p className="rd-muted">
              Trabajamos con inmobiliarias y brokers independientes que
              comparten nuestro estándar de profesionalismo. Si tenés clientes
              interesados en nuestros desarrollos, esquemas de comisiones
              competitivos y acompañamiento integral en cada operación.
            </p>
          </div>
          <p className="rd-checks-t rd-brk-t">Beneficios para brokers</p>
          <ul className="rd-brk-list rd-brk-fila">
            {BROKER_BENEFICIOS.map((b) => (
              <li key={b.titulo} className="rd-brk-item">
                <span className="rd-brk-ic" aria-hidden="true">
                  {b.icono}
                </span>
                <div>
                  <strong>{b.titulo}</strong>
                  <span>{b.desc}</span>
                </div>
              </li>
            ))}
          </ul>
          <div className="rd-form-shell rd-form-ancho">
            <BrokerForm />
          </div>
        </div>
      </section>
    </div>
  );
}
