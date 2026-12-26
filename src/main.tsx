import { StrictMode, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { experiences, profile, projects, type Project, type ProjectImage } from './content'
import './styles.css'

export function Photo({ image }: { image: ProjectImage }) {
  return <figure>
    <a className="photo-link" href={image.src} target="_blank" rel="noreferrer" aria-label={`${image.alt} (open full-size image in a new tab)`}>
      <img src={image.src} alt={image.alt} width={image.width} height={image.height} loading="lazy" decoding="async" />
    </a>
    {image.caption && <figcaption>{image.caption}</figcaption>}
  </figure>
}

export function PhotoGallery({ images }: { images: ProjectImage[] }) {
  return <div className={images.length === 1 ? 'gallery gallery-single' : 'gallery'}>
    {images.map(image => <Photo key={image.src} image={image} />)}
  </div>
}

function ResumeLink() {
  return profile.resumeUrl
    ? <a href={profile.resumeUrl} target="_blank" rel="noreferrer">Resume <span className="file-label">PDF ↗</span></a>
    : <span className="unavailable" title="The resume PDF has not been added yet">Resume <span className="file-label">Soon</span></span>
}

function ProjectVideo({ video }: { video: NonNullable<Project['mediaVideo']> }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const element = ref.current
    if (!element || !video.hls) return
    let disposed = false
    let destroy: (() => void) | undefined
    void import('hls.js').then(({ default: Hls }) => {
        if (disposed) return
        if (!Hls.isSupported()) {
          if (element.canPlayType('application/vnd.apple.mpegurl')) element.src = video.src
          return
        }
        const hls = new Hls({ autoStartLoad: false })
        // The source's low-resolution rendition is unavailable; use its full-HD stream.
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          const level = hls.levels.reduce((best, item, index, levels) => item.width > levels[best].width ? index : best, 0)
          hls.loadLevel = level
        })
        hls.loadSource(video.src)
        hls.attachMedia(element)
        const start = () => hls.startLoad()
        element.addEventListener('play', start, { once: true })
        destroy = () => { element.removeEventListener('play', start); hls.destroy() }
      })
    return () => { disposed = true; destroy?.() }
  }, [video.src, video.hls])
  return <section className="native-video" aria-label={video.title}>
    <h2>{video.title}</h2>
    <video ref={ref} src={video.hls ? undefined : video.src} poster={video.poster} controls playsInline preload="metadata" aria-label={video.title} />
  </section>
}

function Home() {
  return <>
    <div className="home-intro">
      <div className="home-intro-copy">
        <h1>Hi, I’m {profile.name}</h1>
        <p>{profile.about[0]}</p>
      </div>
      <div className="home-portrait-frame">
        <img className="home-portrait" src="/images/siddharth-portrait.webp" alt="Siddharth Iyer smiling in front of a tree, with a city in the background" width="1128" height="1102" />
      </div>
    </div>
    <div className="about">
      {profile.about.slice(1).map(text => <p key={text}>{text}</p>)}
    </div>
    <section className="contact" aria-labelledby="contact-title"><h2 id="contact-title">Get in touch</h2>
      {profile.email ? <p>You can reach me at <a href={`mailto:${profile.email}`}>{profile.email}</a>.</p> : <p className="muted">Contact links will be added here.</p>}
    </section>
  </>
}

function ExperiencePage() {
  return <><header className="page-heading"><p className="eyebrow">The work so far</p><h1>Experience</h1><p className="lead">The teams, products, and problems I’ve worked on.</p></header>
    <div className="experience-list">{experiences.map((entry, index) => <article className="experience" key={`${entry.company}-${index}`}>
      <p className="entry-date">{entry.period}</p><div><h2>{entry.role}</h2><p className="company">{entry.company}{entry.location && ` · ${entry.location}`}</p>
      <ul>{entry.highlights.map(text => <li key={text}>{text}</li>)}</ul></div>
    </article>)}</div><p className="resume-note">For a full overview: <ResumeLink /></p>
  </>
}

function ProjectsPage() {
  return <><header className="page-heading"><h1>Projects &amp; Side Quests</h1><p className="lead">Engineering work and things I explore beyond it.</p></header>
    <div className="project-list">{projects.map(project => <article className="project-row" key={project.slug}>
      <div><div className="project-title"><h2><Link to={`/projects/${project.slug}`}>{project.title}</Link></h2><span className="project-tag">{project.category}</span></div><p>{project.summary}</p></div>{project.year && <span className="entry-date">{project.year}</span>}
    </article>)}</div>
  </>
}

function ProjectPage() {
  const { slug } = useParams()
  const project = projects.find(item => item.slug === slug)
  if (!project) return <NotFound />
  return <><Link className="back-link" to="/projects">← All projects</Link>
    <header className="page-heading project-heading"><p className="project-meta"><span className="project-tag">{project.category}</span>{(project.context || project.year) && <span>{project.context || project.year}</span>}</p><h1>{project.title}</h1><p className="lead">{project.summary}</p>
    {project.technologies.length > 0 && <p className="technologies">{project.technologies.join(' / ')}</p>}
    {(project.sourceUrl || project.liveUrl) && <div className="project-links">{project.sourceUrl && <a href={project.sourceUrl}>Source code ↗</a>}{project.liveUrl && <a href={project.liveUrl}>{project.liveLabel ?? 'Visit project'} ↗</a>}</div>}
    </header>
    {project.poster && <div className="project-poster"><Photo image={project.poster} /></div>}
    <section aria-labelledby="overview-title"><h2 id="overview-title">Overview</h2>{project.paragraphs.map(text => <p key={text}>{text}</p>)}
      {project.production && <div className="production-story">
        <p>{project.production.beforeLink}<a href={project.production.linkUrl} target="_blank" rel="noreferrer">{project.production.linkText}</a>{project.production.afterLink}</p>
        <PhotoGallery images={project.production.images} />
      </div>}
    </section>
    {project.images.length > 0 && <div className="project-photos"><PhotoGallery images={project.images} /></div>}
    {project.mediaVideo && <ProjectVideo key={project.slug} video={project.mediaVideo} />}
    {!!project.videos?.length && <section className="project-videos" aria-labelledby="performances-title">
      <h2 id="performances-title">{project.videoHeading ?? 'Performances'}</h2>
      <p>{project.videoIntro ?? 'Below are some of our performances!'}</p>
      <div className="video-grid">{project.videos.map(video => <div key={video.id}>
        <iframe src={`https://www.youtube.com/embed/${video.id}`} title={video.title} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
        <a className="video-link" href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noreferrer">Watch on YouTube ↗<span className="sr-only"> — {video.title}</span></a>
      </div>)}</div>
    </section>}
  </>
}

function NotFound() {
  return <header className="page-heading"><p className="eyebrow">404</p><h1>Page not found.</h1><p>This page may have moved, or the link may be incorrect.</p><Link to="/">Back to home →</Link></header>
}

function App() {
  const location = useLocation()
  const mainRef = useRef<HTMLElement>(null)
  const previousPath = useRef(location.pathname)
  useEffect(() => {
    const path = location.pathname.replace(/\/$/, '') || '/'
    const project = projects.find(item => `/projects/${item.slug}` === path)
    const page = path === '/' ? 'Home' : path === '/experience' ? 'Experience' : path === '/projects' ? 'Projects' : project?.title ?? 'Page not found'
    document.title = `${page} · ${profile.name}`
    if (previousPath.current !== location.pathname) {
      window.scrollTo(0, 0)
      mainRef.current?.focus({ preventScroll: true })
      previousPath.current = location.pathname
    }
  }, [location.pathname])
  return <div className="site-shell">
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="site-header"><Link className="wordmark" to="/">{profile.name}</Link>
      <nav aria-label="Main navigation"><NavLink to="/" end>Home</NavLink><NavLink to="/experience">Experience</NavLink><NavLink to="/projects">Projects</NavLink><ResumeLink /></nav>
    </header>
    <main id="main" ref={mainRef} tabIndex={-1}><Routes><Route path="/" element={<Home />} /><Route path="/experience" element={<ExperiencePage />} /><Route path="/projects" element={<ProjectsPage />} /><Route path="/projects/:slug" element={<ProjectPage />} /><Route path="*" element={<NotFound />} /></Routes></main>
    <footer><span>© {new Date().getFullYear()} {profile.name}</span><div>{profile.github && <a href={profile.github}>GitHub ↗</a>}{profile.linkedin && <a href={profile.linkedin}>LinkedIn ↗</a>}{profile.email && <a href={`mailto:${profile.email}`}>Email ↗</a>}</div></footer>
  </div>
}

createRoot(document.getElementById('root')!).render(<StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>)
