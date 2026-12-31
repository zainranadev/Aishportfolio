import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowDown, ArrowRight, ArrowUp, BookOpen, Camera, Check, ChevronDown, Clipboard, Dna, FlaskConical, GraduationCap, Mail, Microscope, Moon, Palette, Quote, Sparkles, Sun, User } from 'lucide-react';
import { profile, skills, experience, education, teaching, certifications, leadership, beyondLab } from './data/content.js';
import PersimmonWaft from './components/originkit/ui/persimmon-waft';
import LiquidGlassSpotlightNavigation from './components/ui/liquid-glass-spotlight-navigation';

const LabScene = lazy(() => import('./Scene.jsx'));
const DeepOceanBackground = lazy(() => import('./DeepOceanBackground.jsx'));
const navItems = [
  { id: 'hero', label: 'Home', href: '#hero', icon: <FlaskConical /> },
  { id: 'about', label: 'About', href: '#about', icon: <User /> },
  { id: 'skills', label: 'Skills', href: '#skills', icon: <Dna /> },
  { id: 'research', label: 'Research', href: '#research', icon: <Microscope /> },
  { id: 'education', label: 'Education', href: '#education', icon: <GraduationCap /> },
  { id: 'beyond', label: 'Beyond', href: '#beyond', icon: <Palette /> },
];
const secondaryNavItems = [
  { id: 'contact', label: 'Contact', href: '#contact', icon: <Mail /> },
];

function Doodle({ type = 'spark', className = '' }) {
  const shared = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' };
  const drawings = {
    bacteria: <><ellipse cx="32" cy="32" rx="19" ry="14" transform="rotate(-26 32 32)" {...shared} /><path d="M21 19l-3-6m18 2 1-7m15 13 6-4M16 35l-8 2m32 19 2 6M21 49l-5 5" {...shared} /><circle cx="27" cy="29" r="1.5" fill="currentColor"/><circle cx="37" cy="24" r="1.5" fill="currentColor"/><path d="M27 36q7 5 12-3" {...shared}/></>,
    cell: <><path d="M31 8c5 2 9 0 13 3 8 6 16 7 17 17 2 9-2 14-5 20-5 8-12 13-23 11C20 57 11 49 9 39 7 28 13 18 21 13z" {...shared}/><circle cx="34" cy="33" r="8" {...shared}/><path d="M30 31h.2m8 0h.2M31 37q4 3 7-1M17 25l5 2m26 13 5-2" {...shared}/></>,
    flask: <><path d="M25 9h14m-11 0v18L15 49q-3 6 4 7h27q7-1 4-7L36 27V9" {...shared}/><path d="M21 43q11-6 25 0l5 8H17z" fill="currentColor" opacity=".2"/><circle cx="28" cy="41" r="1.5" fill="currentColor"/><circle cx="39" cy="45" r="2" fill="currentColor"/></>,
    petri: <><ellipse cx="32" cy="31" rx="23" ry="13" {...shared}/><path d="M9 31v9c0 7 10 13 23 13s23-6 23-13v-9" {...shared}/><circle cx="23" cy="29" r="2" fill="currentColor"/><circle cx="37" cy="34" r="2" fill="currentColor"/><circle cx="44" cy="27" r="1.5" fill="currentColor"/></>,
    scope: <><path d="M25 10l13 5-10 22-13-5zM34 40a15 15 0 1 0 19 15M38 19l8 4M18 36l-5 8m-2 5h20m1-5h13" {...shared}/><circle cx="52" cy="18" r="6" {...shared}/></>,
    tubes: <><path d="M15 11h13m-11 0v36a7 7 0 0 0 14 0V11m-14 29h14M39 11h13m-11 0v36a7 7 0 0 0 14 0V11m-14 29h14" {...shared}/></>,
    blood: <><path d="M33 7S15 29 15 40a18 18 0 0 0 36 0C51 29 33 7 33 7z" {...shared}/><path d="M27 39h.2m12 0h.2M28 46q5 5 11 0" {...shared}/></>,
    book: <><path d="M8 15q12-6 24 2v37Q20 46 8 51zm48 0q-12-6-24 2v37q12-8 24-3z" {...shared}/><path d="M14 24q7-2 12 1m-12 5q7-2 12 1m18-6q5-3 12-1m-12 7q5-3 12-1" {...shared}/></>,
    quill: <><path d="M15 51Q43 11 56 9q2 23-34 45m8-13 11 2m-6-11 11 1M15 53l-5 3" {...shared}/></>,
    paint: <><path d="M14 48q-5 6-8 1t4-10l24-25 12 12-25 24q-3 2-7-2zm22-37 7-6q3-3 6 0l5 5q3 3 0 6l-6 7" {...shared}/></>,
    camera: <><path d="M9 22h11l4-7h16l5 7h11v34H9z" {...shared}/><circle cx="32" cy="37" r="10" {...shared}/><circle cx="49" cy="28" r="2" fill="currentColor"/></>,
    spark: <><path d="M32 5l4 20 19 7-19 5-4 20-5-20-19-5 19-7zM52 8v12m-6-6h12M12 43v13m-6-7h13" {...shared}/></>,
    arrow: <><path d="M8 46Q25 9 53 21m0 0-13-2m13 2-6 12" {...shared}/></>,
  };
  return <svg className={`doodle doodle-${type} ${className}`} viewBox="0 0 64 64" aria-hidden="true">{drawings[type] || drawings.spark}</svg>;
}

function SectionHead({ eyebrow, title, note, id }) {
  return <div className="section-head" id={id}><span className="eyebrow"><span className="eyebrow-dot" />{eyebrow}</span><h2>{title}</h2>{note && <p className="handnote">{note}</p>}</div>;
}

function FactCount({ fact, reduced }) {
  const [count, setCount] = useState(reduced ? Number(fact.value) : 0);
  const numberRef = useRef(null);
  useEffect(() => {
    if (reduced) { setCount(Number(fact.value)); return undefined; }
    const element = numberRef.current;
    if (!element) return undefined;
    let frame;
    const target = Number(fact.value);
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const tick = (now) => {
        const progress = Math.min((now - start) / 900, 1);
        const eased = 1 - (1 - progress) ** 3;
        setCount(target * eased);
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: .55 });
    observer.observe(element);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [fact.value, reduced]);
  const value = fact.value.includes('.') ? count.toFixed(1) : Math.round(count);
  return <span ref={numberRef} className="fact-number">{value}{fact.suffix}</span>;
}

function App() {
  const prefersReducedMotion = useReducedMotion();
  const [dark, setDark] = useState(() => { try { return localStorage.getItem('ayesha-theme') === 'dark'; } catch { return false; } });
  const [active, setActive] = useState('hero');
  const [copied, setCopied] = useState(false);
  const [egg, setEgg] = useState(false);
  const [mascotClicks, setMascotClicks] = useState(0);
  const [selectedSkill, setSelectedSkill] = useState(null);
  const skillsSection = useRef(null);
  const trackRef = useRef(null);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    try { localStorage.setItem('ayesha-theme', dark ? 'dark' : 'light'); } catch { /* private browsing */ }
  }, [dark]);

  useEffect(() => {
    const sections = [...document.querySelectorAll('main section[id], header[id]')];
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => { if (entry.isIntersecting) setActive(entry.target.id); }), { rootMargin: '-35% 0px -55% 0px' });
    sections.forEach((section) => observer.observe(section));
    return () => { observer.disconnect(); };
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) return;
    let lenis;
    let ctx;
    let rafId;
    let disposed = false;
    import('lenis').then(({ default: Lenis }) => {
      if (disposed) return;
      lenis = new Lenis({ duration: 1.05, smoothWheel: true });
      const raf = (time) => { lenis?.raf(time); rafId = requestAnimationFrame(raf); };
      rafId = requestAnimationFrame(raf);
      import('gsap').then(async ({ gsap }) => {
        if (disposed) return;
        const { ScrollTrigger } = await import('gsap/ScrollTrigger');
        if (disposed) return;
        gsap.registerPlugin(ScrollTrigger);
        lenis.on('scroll', ScrollTrigger.update);
        ctx = gsap.context(() => {
          // Ambient orbs drift dynamically through the whole scroll journey
          gsap.to('.orb-1', { y: 180, x: 110, scale: 1.25, ease: 'none', scrollTrigger: { trigger: 'main', start: 'top top', end: 'bottom bottom', scrub: 1.2 } });
          gsap.to('.orb-2', { y: -220, x: -130, scale: 1.18, ease: 'none', scrollTrigger: { trigger: 'main', start: 'top top', end: 'bottom bottom', scrub: 1.4 } });
          gsap.to('.orb-3', { y: -160, x: 90, scale: 1.3, ease: 'none', scrollTrigger: { trigger: 'main', start: 'top top', end: 'bottom bottom', scrub: 1.1 } });

          // Hero 3D depth parallax on scroll
          gsap.to('.hero-copy', { y: -68, scale: 0.96, opacity: 0.25, transformPerspective: 1100, rotateX: 6, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.9 } });
          gsap.to('.hero-art', { y: -95, scale: 1.07, rotate: 3, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.9 } });
          gsap.to('.hero-bacteria', { y: -140, x: -35, rotate: -38, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.8 } });
          gsap.to('.hero-spark', { y: -180, x: 30, rotate: 65, scale: 1.35, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.8 } });
          gsap.to('.hero-tubes', { y: -110, x: 25, rotate: 24, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.8 } });
          gsap.to('.scroll-cue', { y: 30, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: '10% top', end: '35% top', scrub: true } });

          // Kinetic 3D section heading reveals & handwritten marginalia parallax
          gsap.utils.toArray('.section-head h2').forEach((heading) => {
            gsap.fromTo(heading,
              { y: 46, opacity: 0, rotateX: 18, transformPerspective: 1000, filter: 'blur(8px)' },
              { y: 0, opacity: 1, rotateX: 0, filter: 'blur(0px)', duration: 0.85, ease: 'power3.out', scrollTrigger: { trigger: heading, start: 'top 86%', toggleActions: 'play none none reverse' } }
            );
          });
          gsap.utils.toArray('.handnote').forEach((note) => {
            gsap.fromTo(note, { y: 24, rotate: -14, opacity: 0 }, { y: -14, rotate: -4, opacity: 1, ease: 'none', scrollTrigger: { trigger: note, start: 'top 92%', end: 'top 40%', scrub: 0.9 } });
          });

          // About glass card & 3D fan-out fact stack
          gsap.fromTo('.about-body',
            { y: 55, scale: 0.94, rotateX: 8, transformPerspective: 1100, opacity: 0 },
            { y: 0, scale: 1, rotateX: 0, opacity: 1, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.about-body', start: 'top 85%', toggleActions: 'play none none reverse' } }
          );
          gsap.fromTo('.fact-card',
            { y: 70, scale: 0.86, rotateY: 22, transformPerspective: 1000, opacity: 0 },
            { y: 0, scale: 1, rotateY: 0, opacity: 1, stagger: 0.12, duration: 0.85, ease: 'back.out(1.4)', scrollTrigger: { trigger: '.fact-stack', start: 'top 85%', toggleActions: 'play none none reverse' } }
          );
          gsap.to('.fact-0', { y: -22, rotate: -6, ease: 'none', scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: 1 } });
          gsap.to('.fact-1', { y: -44, rotate: 4, ease: 'none', scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: 1 } });
          gsap.to('.fact-2', { y: -18, rotate: -4, ease: 'none', scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: 1 } });

          // Research timeline line + floating side doodles
          gsap.utils.toArray('.timeline-line').forEach((line) => gsap.fromTo(line, { scaleY: 0, transformOrigin: 'top' }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: line.closest('.timeline'), start: 'top 68%', end: 'bottom 70%', scrub: 0.8 } }));
          gsap.utils.toArray('.doodle-side').forEach((side, idx) => {
            gsap.fromTo(side, { y: 45, rotate: idx % 2 ? -14 : 14 }, { y: -45, rotate: idx % 2 ? 12 : -12, ease: 'none', scrollTrigger: { trigger: side.closest('.timeline-item'), start: 'top bottom', end: 'bottom top', scrub: 1 } });
          });

          // Education 3D lift + rising flask liquid + aside parallax
          gsap.fromTo('.education-card',
            { y: 60, scale: 0.93, rotateX: 12, transformPerspective: 1100, opacity: 0 },
            { y: 0, scale: 1, rotateX: 0, opacity: 1, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.education-card', start: 'top 86%', toggleActions: 'play none none reverse' } }
          );
          gsap.utils.toArray('.flask-fill').forEach((fill) => gsap.fromTo(fill, { scaleY: 0.1, transformOrigin: 'bottom' }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: fill.closest('.education-card'), start: 'top 90%', end: 'bottom 25%', scrub: 0.8 } }));
          gsap.to('.education-aside', { y: -38, rotate: 6, ease: 'none', scrollTrigger: { trigger: '.education', start: 'top bottom', end: 'bottom top', scrub: 1 } });

          // Teaching glassboard 3D tilt settle
          gsap.fromTo('.teaching-board',
            { y: 55, scale: 0.92, rotateX: 14, rotate: -4, transformPerspective: 1200, opacity: 0.4 },
            { y: 0, scale: 1, rotateX: 0, rotate: -1, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.teaching', start: 'top 88%', end: 'top 32%', scrub: 0.9 } }
          );
          gsap.to('.teaching-doodle', { y: -48, rotate: 12, ease: 'none', scrollTrigger: { trigger: '.teaching', start: 'top bottom', end: 'bottom top', scrub: 1 } });

          // Beyond scrapbook polaroid fan-out
          gsap.fromTo('.scrapbook-note',
            { y: 40, rotate: -12, opacity: 0 },
            { y: -12, rotate: -4, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.scrapbook', start: 'top 88%', end: 'top 38%', scrub: 0.9 } }
          );
          gsap.utils.toArray('.polaroid').forEach((card, idx) => {
            const targetRot = [3, -4, 2, -2][idx] ?? 0;
            gsap.fromTo(card,
              { y: 65 + idx * 14, rotate: targetRot * 2.6, scale: 0.9, opacity: 0 },
              { y: 0, rotate: targetRot, scale: 1, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.scrapbook', start: 'top 88%', end: 'top 35%', scrub: 1 } }
            );
          });

          // Certification & Contact reveal
          gsap.fromTo('.cert-card',
            { y: 44, scale: 0.94, opacity: 0 },
            { y: 0, scale: 1, opacity: 1, duration: 0.85, ease: 'power3.out', scrollTrigger: { trigger: '.cert-card', start: 'top 88%', toggleActions: 'play none none reverse' } }
          );
          gsap.fromTo('.contact-form',
            { y: 60, rotateY: -8, transformPerspective: 1100, opacity: 0 },
            { y: 0, rotateY: 0, opacity: 1, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.contact-layout', start: 'top 84%', toggleActions: 'play none none reverse' } }
          );

          // Skills horizontal scroll pin on desktop
          const mm = gsap.matchMedia();
          mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
            const track = trackRef.current;
            const section = skillsSection.current;
            if (!track || !section) return undefined;
            const tween = gsap.to(track, { x: () => Math.min(0, window.innerWidth - track.scrollWidth - 100), ease: 'none', scrollTrigger: { trigger: section, start: 'top top', end: () => `+=${Math.max(600, track.scrollWidth - window.innerWidth + 180)}`, pin: true, scrub: 1, invalidateOnRefresh: true } });
            return () => tween.scrollTrigger?.kill();
          });
          window.setTimeout(() => ScrollTrigger.refresh(), 100);
        });
      });
    });
    return () => { disposed = true; cancelAnimationFrame(rafId); ctx?.revert(); lenis?.destroy(); };
  }, [prefersReducedMotion]);

  const copyEmail = async () => {
    try { await navigator.clipboard.writeText(profile.email); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { window.location.href = `mailto:${profile.email}`; }
  };
  const handleMascot = () => { setMascotClicks((count) => { const next = count + 1; if (next >= 5) { setEgg(true); setTimeout(() => setEgg(false), 3200); return 0; } return next; }); };
  const handleSubmit = (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const subject = `Portfolio message from ${data.get('name')}`;
    const body = `Hello Ayesha,\n\n${data.get('message')}\n\nFrom: ${data.get('name')}\nEmail: ${data.get('email')}`;
    window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };
  const jumpTo = (id) => { document.getElementById(id)?.scrollIntoView({ behavior: prefersReducedMotion ? 'instant' : 'smooth' }); };
  const navActiveId = active === 'teaching' || active === 'leadership'
    ? 'education'
    : active === 'certification'
      ? 'beyond'
      : active;

  return <>
    <div className="ambient-orbs" aria-hidden="true">
      <span className="orb orb-1" />
      <span className="orb orb-2" />
      <span className="orb orb-3" />
    </div>
    <Suspense fallback={null}>
      <DeepOceanBackground dark={dark} reduced={prefersReducedMotion} />
    </Suspense>
    <div className="persimmon-bg" aria-hidden="true">
      <PersimmonWaft
        background="transparent"
        size={42}
        speed={4}
        roam={8}
        follow={false}
        orandaColors={{ cap: '#D5360C', body: '#DE5024', fins: '#E6D5BD' }}
        style={{ width: '100%', height: '100%', aspectRatio: 'auto' }}
      />
    </div>
    <div className="nav-wrap">
      <a className="wordmark" href="#hero" aria-label="Ayesha Fatima, back to top" onClick={(event) => { event.preventDefault(); setActive('hero'); jumpTo('hero'); }}>
        <span className="monogram"><FlaskConical size={20} strokeWidth={1.8}/></span>
        <span className="wordmark-text">ayesha<span className="wordmark-period">.</span></span>
      </a>
      <LiquidGlassSpotlightNavigation
        className="nav-spotlight"
        items={navItems}
        secondaryItems={secondaryNavItems}
        activeId={navActiveId}
        label="Main navigation"
        theme={dark ? 'dark' : 'light'}
        accent="#D5360C"
        beam="#E6D5BD"
        beamStrength={1}
        glass={{ blur: 12, opacity: 0.72, saturation: 1.5, edge: 1, distortion: 18, tint: '#101010' }}
        style={{ '--lgs-ink': '#E6D5BD' }}
        motion={!prefersReducedMotion}
        onNavigate={(item, event) => {
          event.preventDefault();
          setActive(item.id);
          jumpTo(item.id);
        }}
      />
      <div className="nav-actions">
        <button className="icon-button theme-toggle" type="button" onClick={() => setDark(!dark)} aria-label={`Switch to ${dark ? 'light' : 'dark'} theme`}>
          {dark ? <Sun size={18}/> : <Moon size={18}/>}
        </button>
      </div>
    </div>

    <main>
      <header className="hero section-shell" id="hero">
        <div className="hero-papergrain" aria-hidden="true" />
        <div className="hero-copy">
          <motion.span className="eyebrow hero-eyebrow" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .6 }}><span className="eyebrow-dot"/>Laboratory notes · Lahore, Pakistan</motion.span>
          <h1 aria-label={profile.name}>{profile.name.split('').map((letter, index) => <motion.span key={index} className="letter" aria-hidden="true" initial={prefersReducedMotion ? false : { opacity: 0, y: 28, rotate: 4 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: prefersReducedMotion ? 0 : .12 + index * .045, duration: .45 }}>{letter === ' ' ? '\u00a0' : letter}</motion.span>)}</h1>
          <p className="hero-role">{profile.headline}</p><p className="hero-location">{profile.location}</p>
          <div className="hero-actions"><a className="button button-primary" href="#research">View my research <ArrowRight size={17}/></a><a className="button button-secondary" href="#contact">Contact me <Mail size={16}/></a></div>
          <div className="hero-caption"><span className="caption-rule"/>Curiosity, culture by culture.</div>
        </div>
        <div className="hero-art" role="img" aria-label="An animated DNA helix with friendly floating cells">
          <div className="hero-art-glow"/><Suspense fallback={<div className="scene-fallback"><Doodle type="bacteria"/><Doodle type="flask"/></div>}><LabScene reduced={prefersReducedMotion}/></Suspense>
          <Doodle type="bacteria" className="hero-bacteria"/><Doodle type="spark" className="hero-spark"/><Doodle type="tubes" className="hero-tubes"/>
          <button className="mascot-chip" onClick={handleMascot} aria-label="Say hello to the lab mascot"><span className="mascot-face">◡</span><span>little lab friend</span></button>
          <AnimatePresence>{egg && <motion.div className="easter-egg" initial={{ opacity: 0, scale: .8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>A tiny discovery! Keep being curious <Sparkles size={14}/></motion.div>}</AnimatePresence>
        </div>
        <a className="scroll-cue" href="#about"><span>Scroll to explore</span><ArrowDown size={15}/></a>
      </header>

      <section className="about section-shell section-pad" id="about">
        <SectionHead eyebrow="A little about me" title={<>Science, with a <em>human touch.</em></>} note="a note from the lab notebook →"/>
        <div className="about-layout"><div className="about-body"><p>{profile.about}</p><div className="about-inline-note"><Doodle type="arrow"/><span>Research-minded, people-centered.</span></div></div>
          <div className="fact-stack">{profile.facts.map((fact, i) => <div key={fact.label} className={`fact-card fact-${i}`}><FactCount fact={fact} reduced={prefersReducedMotion}/><span className="fact-label">{fact.label}</span><Doodle type={['spark','petri','cell'][i]} /></div>)}</div>
        </div>
      </section>

      <section className="skills-section section-pad" id="skills" ref={skillsSection}>
        <div className="section-shell skills-shell"><SectionHead eyebrow="Tools of the trade" title={<>Skills I've <em>grown.</em></>} note="tap a dish to take a closer look"/>
          <div className="skills-track" ref={trackRef}>{skills.map((group, index) => <motion.article role="button" tabIndex={0} key={group.title} className={`skill-card skill-${group.color} ${selectedSkill === index ? 'skill-selected' : ''}`} onClick={() => setSelectedSkill(selectedSkill === index ? null : index)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedSkill(selectedSkill === index ? null : index); } }} aria-expanded={selectedSkill === index} whileHover={prefersReducedMotion ? {} : { y: -7, rotate: index % 2 ? 1 : -1 }} whileTap={{ scale: .985 }}>
            <div className="petri-art"><Doodle type={['petri','flask','scope'][index]}/><span className="petri-dot dot-a"/><span className="petri-dot dot-b"/><span className="petri-dot dot-c"/></div><span className="skill-index">0{index + 1} · {group.items.length} areas</span><h3>{group.title}</h3><p className="skill-note">{group.note}</p><span className="skill-divider"/>
            <ul>{group.items.map((item) => <li key={item}><span className="tiny-check"><Check size={12}/></span>{item}</li>)}</ul><span className="skill-expand">{selectedSkill === index ? 'Close details' : 'Explore this dish'} <ChevronDown size={15}/></span>
          </motion.article>)}</div>
          <div className="skills-mobile-note"><ArrowRight size={16}/> Swipe to explore each area</div>
        </div>
      </section>

      <section className="research section-shell section-pad" id="research">
        <SectionHead eyebrow="Research & laboratory experience" title={<>Learning by <em>doing.</em></>} note="a timeline of time at the bench"/>
        <div className="timeline"><div className="timeline-line" aria-hidden="true"/>{experience.map((item, index) => <motion.article key={item.organization} className={`timeline-item timeline-${index}`} initial={{ opacity: 0, x: index % 2 ? 24 : -24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: .15 }} transition={{ duration: .55 }}><div className={`timeline-node node-${item.accent}`}><span/></div><div className="timeline-card"><div className="timeline-top"><span className="timeline-date">{item.date}</span><span className="timeline-number">0{index + 1}</span></div><h3>{item.role}</h3><p className="timeline-org">{item.organization}{item.location ? ` · ${item.location}` : ''}</p><ul>{item.details.map((detail) => <li key={detail}>{detail}</li>)}</ul></div><div className="timeline-side doodle-side"><Doodle type={['flask','scope','tubes'][index]}/></div></motion.article>)}</div>
      </section>

      <section className="education section-pad" id="education"><div className="section-shell"><SectionHead eyebrow="The learning continues" title={<>Growing a <em>foundation.</em></>}/><div className="education-layout"><article className="education-card"><div className="education-badge"><GraduationCap size={23}/></div><div><span className="education-dates">{education.dates}</span><h3>{education.degree}</h3><p>{education.institution}</p><span className="cgpa-pill">Current CGPA <strong>{education.cgpa}</strong></span></div><div className="education-flask" aria-hidden="true"><svg viewBox="0 0 80 120"><path d="M29 8h22M34 8v38L13 91q-8 15 9 17h36q17-2 9-17L46 46V8" className="flask-outline"/><path d="M23 80q16-10 34 0l13 20q3 7-7 8H18q-10-1-6-9z" className="flask-fill"/></svg><Doodle type="spark"/></div></article><div className="education-aside"><Doodle type="book"/><p>One page, one experiment, one new question at a time.</p></div></div></div></section>

      <section className="teaching section-shell section-pad" id="teaching"><div className="teaching-board"><div className="board-top"><span>Today's lesson</span><span className="chalk-star">✳</span></div><h2>Teaching makes<br/>learning <em>come alive.</em></h2><p>{teaching}</p><div className="board-bottom"><span>Explain with care · Listen with curiosity</span><Doodle type="spark"/></div></div><div className="teaching-doodle"><Doodle type="book"/><span>science, simply shared</span></div></section>

      <section className="leadership section-pad" id="leadership"><div className="section-shell"><SectionHead eyebrow="Outside the lab, too" title={<>Making room for <em>community.</em></>}/><div className="leadership-grid">{leadership.map((item, index) => <motion.article className={`leadership-card leader-${index % 4}`} key={item} initial={{ opacity: 0, y: 18, rotate: 0 }} whileInView={{ opacity: 1, y: 0, rotate: prefersReducedMotion ? 0 : (index % 2 ? 1 : -1) }} viewport={{ once: true }} transition={{ delay: prefersReducedMotion ? 0 : index * .055 }} whileHover={prefersReducedMotion ? {} : { y: -5, rotate: 0 }}><span className="leadership-index">0{index + 1}</span><span className="leadership-mark">{index % 2 ? <Sparkles size={18}/> : <Quote size={18}/>}</span><p>{item}</p></motion.article>)}</div></div></section>

      <section className="beyond section-shell section-pad" id="beyond"><SectionHead eyebrow="Beyond the lab" title={<>A curious eye for <em>the world.</em></>} note="little things that inspire"/><div className="scrapbook"><div className="scrapbook-note"><Doodle type="quill"/><p>Outside the lab,<br/>I find colour, stories<br/>and ways to see anew.</p><span>— field notes</span></div>{beyondLab.map((item, index) => <article className={`polaroid polaroid-${index}`} key={item}><div className={`polaroid-art art-${index}`} aria-hidden="true">{index === 0 ? <Doodle type="book"/> : index === 1 ? <BookOpen/> : index === 2 ? <Palette/> : <Camera/>}<span>{['نظم','one more page','colour study','light & shadow'][index]}</span></div><p>{item}</p></article>)}<Doodle type="spark" className="scrapbook-spark"/></div></section>

      <section className="certification section-shell" id="certification">{certifications.map((certification) => <div className="cert-card" key={certification}><span className="cert-icon"><Check size={18}/></span><div><span className="eyebrow">One more thing</span><h2>{certification}</h2></div><Doodle type="spark"/></div>)}</section>

      <section className="contact section-pad" id="contact"><div className="section-shell contact-layout"><div className="contact-copy"><SectionHead eyebrow="Let's connect" title={<>Good things start<br/>with a <em>conversation.</em></>}/><p>For research, laboratory and biotechnology opportunities, get in touch.</p><div className="email-row"><a href={`mailto:${profile.email}`}>{profile.email}</a><button type="button" className="copy-button" onClick={copyEmail} aria-label="Copy email address">{copied ? <Check size={17}/> : <Clipboard size={17}/>}<span>{copied ? 'Copied!' : 'Copy email'}</span></button>{copied && <span className="copy-burst" aria-hidden="true"><Doodle type="spark"/><Doodle type="spark"/></span>}</div><Doodle type="blood" className="contact-doodle"/></div><form className="contact-form" onSubmit={handleSubmit}><span className="form-note">Write me a little note <span>✳</span></span><label htmlFor="name">Your name</label><input id="name" name="name" type="text" autoComplete="name" placeholder="What should I call you?" required maxLength="100"/><label htmlFor="email">Your email</label><input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required maxLength="254"/><label htmlFor="message">Your message</label><textarea id="message" name="message" rows="4" placeholder="Tell me what's on your mind…" required maxLength="3000"/><button className="button button-primary submit-button" type="submit">Open email draft <ArrowRight size={16}/></button><p className="form-footnote">Your email app will open with your message ready.</p></form></div></section>
    </main>

    <footer className="footer"><div className="section-shell footer-inner"><button type="button" className="footer-mascot" onClick={handleMascot} aria-label="Wave to the lab mascot"><Doodle type="cell"/><span>bye for now!</span></button><a className="footer-wordmark" href="#hero">Made of questions &amp; curiosity <span>✳</span></a><button type="button" className="back-top" onClick={() => jumpTo('hero')} aria-label="Back to top"><ArrowUp size={17}/><span>Back to top</span></button></div></footer>
  </>;
}

export default App;
