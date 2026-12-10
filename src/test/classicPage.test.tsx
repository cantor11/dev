import { PROJECT_CASES } from '@/data/projectCases';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SKILL_GROUPS } from '@/data/portfolioData';
import { ClassicPage } from '@/pages/classic/ClassicPage';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

vi.mock('@/utils/webglSupport', () => ({ detectWebGLSupport: () => 'software' }));

describe('Classic portfolio page (no 3D)', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '#clasica');
    usePortfolioStore.setState({ appPhase: 'classic', classicNotice: 'none', locale: 'es' });
  });

  it('has one h1 and the six sections of a portfolio, in order, with a section nav', () => {
    render(<ClassicPage />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    const h2 = within(screen.getByRole('main'))
      .getAllByRole('heading', { level: 2 })
      .map((h) => h.textContent);
    expect(h2).toEqual(['Sobre mí', 'Experiencia', 'Proyectos', 'Habilidades', 'Formación', 'Trabajemos juntos']);
    const nav = screen.getByRole('navigation', { name: 'Secciones' });
    expect(within(nav).getAllByRole('link')).toHaveLength(6);
    expect(document.body.textContent).not.toContain(String.fromCharCode(0x2014));
  });

  it('shows every project with its result and public code, plus the skills by domain', () => {
    render(<ClassicPage />);
    const cases = PROJECT_CASES;
    for (const study of cases) {
      const card = screen.getByRole('article', { name: study.title.es });
      expect(within(card).getByText(study.outcome.es)).toBeInTheDocument();
      expect(within(card).getByRole('link', { name: /Código/ })).toHaveAttribute('href', study.repoUrl);
    }
    for (const group of SKILL_GROUPS) {
      expect(screen.getByRole('heading', { level: 3, name: group.title.es })).toBeInTheDocument();
    }
    // Both jobs in the experience timeline
    expect(screen.getByRole('article', { name: 'Practicante de Investigación y Desarrollo' })).toBeInTheDocument();
  });

  it('keeps contact one step away and leads back to the cover', () => {
    render(<ClassicPage />);
    const heroMail = screen.getByRole('link', { name: 'Correo' });
    expect(heroMail).toHaveAttribute('href', '#contacto-formulario');
    fireEvent.click(heroMail);
    expect(document.activeElement).toBe(document.getElementById('cf-name'));

    const contact = screen.getByRole('region', { name: 'Trabajemos juntos' });
    expect(within(contact).getByRole('link', { name: 'jcantor.dev@gmail.com' })).toHaveAttribute(
      'href',
      'mailto:jcantor.dev@gmail.com',
    );
    expect(within(contact).getByRole('link', { name: /\/in\/jr-cantor/ })).toHaveAttribute(
      'href',
      'https://www.linkedin.com/in/jr-cantor/',
    );
    fireEvent.click(within(contact).getByRole('button', { name: /Hoja de vida/ }));
    expect(usePortfolioStore.getState().resumeModalOpen).toBe(true);
    usePortfolioStore.setState({ resumeModalOpen: false });
    expect(within(contact).queryByRole('link', { name: /ATS/ })).toBeNull();
    expect(within(contact).getByText('Eric Blandon')).toBeInTheDocument();
    expect(within(contact).getByText('Anderson Alban')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /volver a la portada/ }));
    expect(usePortfolioStore.getState().appPhase).toBe('landing');
    expect(window.location.hash).toBe('');
  });

  it('explains why it opened and offers the 3D view on software rendering', () => {
    usePortfolioStore.setState({ classicNotice: 'software' });
    render(<ClassicPage />);
    expect(screen.getByText(/sin aceleración gráfica/).closest('[role="status"]')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Abrir el 3D de todos modos' }));
    expect(usePortfolioStore.getState().appPhase).toBe('world');
  });

  it('runs console commands from the portfolio data, in Spanish and English', () => {
    render(<ClassicPage />);
    const input = screen.getByLabelText('Escribe un comando de la consola');
    fireEvent.change(input, { target: { value: 'help' } });
    fireEvent.submit(input.closest('form') as HTMLFormElement);
    const log = screen.getByRole('log', { name: /junior@portafolio/ });
    expect(within(log).getByText('Comandos disponibles:')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'proyectos' }));
    const firstCase = PROJECT_CASES[0];
    expect(within(log).getByText(new RegExp(firstCase?.title.es ?? ''))).toBeInTheDocument();

    fireEvent.change(input, { target: { value: 'rm -rf' } });
    fireEvent.submit(input.closest('form') as HTMLFormElement);
    expect(within(log).getByText(/comando no encontrado: rm -rf/)).toBeInTheDocument();
  });

  it('validates the contact form and sends it through the serverless endpoint', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('{"ok":true}', { status: 200, headers: { 'content-type': 'application/json' } }));
    render(<ClassicPage />);
    const form = document.getElementById('contacto-formulario') as HTMLFormElement;
    fireEvent.submit(form);
    expect(screen.getByText('Escribe tu nombre o el de tu empresa.')).toBeInTheDocument();
    expect(screen.getByLabelText('Nombre o empresa')).toHaveAttribute('aria-invalid', 'true');
    expect(fetchMock).not.toHaveBeenCalled();

    const setLocale = () => fireEvent.click(screen.getByRole('button', { name: /cambiar idioma|switch language/i }));
    setLocale();
    expect(screen.getByText('Enter your name or your company.')).toBeInTheDocument();
    setLocale();
    expect(screen.getByText('Escribe tu nombre o el de tu empresa.')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Nombre o empresa'), { target: { value: 'Ana Gómez' } });
    fireEvent.change(screen.getByLabelText('Tu correo'), { target: { value: 'ana@empresa.co' } });
    fireEvent.change(screen.getByLabelText('Mensaje'), { target: { value: 'Hola Junior, conversemos sobre una vacante.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Datos y ETL' }));
    expect(screen.getByLabelText('Asunto')).toHaveValue('Datos y ETL');
    fireEvent.change(screen.getByLabelText('Asunto'), { target: { value: '' } });
    fireEvent.submit(form);
    expect(screen.getByLabelText('Asunto')).toHaveFocus();
    expect(screen.getByText('Escribe un asunto de al menos 3 caracteres.')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Asunto'), { target: { value: 'Consulta sobre un flujo de datos' } });
    setLocale();
    expect(screen.getByLabelText('Subject')).toHaveValue('Consulta sobre un flujo de datos');
    setLocale();
    const authorization = within(form).getByRole('checkbox', { name: /Autorizo a Junior Cantor/ });
    expect(authorization).not.toBeChecked();
    expect(within(form).getByRole('link', { name: /Política de privacidad/ })).toHaveAttribute('href', expect.stringMatching(/\/privacidad\/$/));
    fireEvent.submit(form);
    expect(authorization).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.click(authorization);
    fireEvent.submit(form);
    expect(await screen.findByText('¡Mensaje enviado!')).toBeInTheDocument();
    expect(document.querySelector('.mail-dispatch')).not.toBeNull();
    const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(body).toMatchObject({
      name: 'Ana Gómez', topic: 'Consulta sobre un flujo de datos', company: '', locale: 'es', privacyVersion: '2026-12-09',
    });
    fetchMock.mockRestore();
  });

  it('keeps a copyable draft on the page when the endpoint resolves to static HTML', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('<html></html>', { status: 200, headers: { 'content-type': 'text/html' } }));
    render(<ClassicPage />);
    fireEvent.change(screen.getByLabelText('Nombre o empresa'), { target: { value: 'Ana Gómez' } });
    fireEvent.change(screen.getByLabelText('Tu correo'), { target: { value: 'ana@empresa.co' } });
    fireEvent.change(screen.getByLabelText('Mensaje'), { target: { value: 'Hola Junior, conversemos sobre una vacante.' } });
    fireEvent.click(screen.getByRole('checkbox', { name: /Autorizo a Junior Cantor/ }));
    fireEvent.submit(document.getElementById('contacto-formulario') as HTMLFormElement);
    expect(await screen.findByRole('heading', { name: 'Borrador de correo' })).toHaveFocus();
    expect(screen.queryByText('¡Mensaje enviado!')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copiar mensaje' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Abrir app de correo' })).toHaveAttribute('href', expect.stringMatching(/^mailto:/));
    fireEvent.click(screen.getByRole('button', { name: 'Editar mensaje' }));
    expect(screen.getByLabelText('Mensaje')).toHaveValue('Hola Junior, conversemos sobre una vacante.');
    fetchMock.mockRestore();
  });

  it('opens the assistant from the corner and closes it with Escape', () => {
    render(<ClassicPage />);
    const launcher = screen.getByRole('button', { name: 'Preguntarle al asistente' });
    expect(launcher).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(launcher);
    expect(launcher).toHaveAttribute('aria-expanded', 'true');
    expect(document.querySelector('.classic-chat')).toHaveAttribute('data-open', 'true');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(launcher).toHaveAttribute('aria-expanded', 'false');
  });

  it('lets visitors toggle animations and enable WorkTogether scrollytelling from reduced motion', () => {
    localStorage.setItem('jc-portfolio-motion', 'off');
    render(<ClassicPage />);
    const story = document.querySelector('.worktogether');
    expect(story).toHaveAttribute('data-scrolly', 'off');
    const enableBtn = screen.getByRole('button', { name: 'Activar animación de scroll' });
    fireEvent.click(enableBtn);
    expect(story).toHaveAttribute('data-scrolly', 'on');
    expect(localStorage.getItem('jc-portfolio-motion')).toBe('on');

    fireEvent.click(screen.getByRole('button', { name: 'Pausar animaciones' }));
    expect(story).toHaveAttribute('data-scrolly', 'off');
    expect(localStorage.getItem('jc-portfolio-motion')).toBe('off');
    localStorage.removeItem('jc-portfolio-motion');
  });

  it('filters project case studies by domain and restores all projects', () => {
    render(<ClassicPage />);
    const group = screen.getByRole('group', { name: 'Filtrar proyectos por dominio' });
    const dataBtn = within(group).getByRole('button', { name: /Datos e IA/ });
    fireEvent.click(dataBtn);
    expect(dataBtn).toHaveAttribute('aria-pressed', 'true');
    const list = screen.getByRole('region', { name: 'Casos de estudio' });
    expect(list).toHaveAttribute('tabindex', '0');
    expect(within(list).getByRole('article', { name: /AI-Triage/ })).toBeInTheDocument();
    expect(screen.getByRole('article', { name: /Data mart de ventas/ })).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: /Nail Studio/ })).toBeNull();

    fireEvent.click(within(group).getByRole('button', { name: /Software/ }));
    for (const study of PROJECT_CASES) {
      if (!study.demoUrl) continue;
      const card = screen.getByRole('article', { name: study.title.es });
      expect(within(card).getByRole('link', { name: /Demo/ })).toHaveAttribute('href', study.demoUrl);
    }

    const allBtn = within(group).getByRole('button', { name: /Todos/ });
    fireEvent.click(allBtn);
    expect(allBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('article', { name: /Nail Studio/ })).toBeInTheDocument();
  });

  it('syncs theme-color meta and live terminal locale on theme and language toggles', () => {
    localStorage.setItem('jc-portfolio-motion', 'off');
    render(<ClassicPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar a tema claro' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.querySelector('meta[name="theme-color"][data-dynamic]')?.getAttribute('content')).toBe('#eae5da');

    fireEvent.click(screen.getByRole('button', { name: /Cambiar idioma a inglés/ }));
    expect(document.documentElement.lang).toBe('en');
    const log = screen.getByRole('log', { name: /junior@portfolio/ });
    expect(log.textContent).toContain('Spanish native, English B2');
    expect(log.textContent).not.toContain('Español nativo');

    // Restore defaults for sibling tests
    usePortfolioStore.getState().setTheme('dark');
    usePortfolioStore.getState().setLocale('es');
    localStorage.removeItem('jc-portfolio-motion');
  });
});
