import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BottomTelemetryHUD } from '@/components/hud/BottomTelemetryHUD';
import { ReactiveCursor } from '@/components/hud/ReactiveCursor';
import { TopNavHUD } from '@/components/hud/TopNavHUD';
import { DetailDialog25D } from '@/components/modals/DetailDialog25D';
import { NODE_DETAILS } from '@/data/portfolioDetails';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

describe('HUD, Theme Switcher, Graphics Config, Email Composer & DetailDialog25D', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '#sobre-mi');
    document.documentElement.dataset.theme = 'dark';
    usePortfolioStore.setState({
      currentSection: 'sobre-mi',
      targetSection: 'sobre-mi',
      isTransitioning: false,
      transitionRequestId: 0,
      hoveredNodeId: null,
      selectedNodeId: null,
      focusedNodeId: null,
      initialModalView: 'overview',
      locale: 'es',
      theme: 'dark',
      qualityPreset: 'balanced',
      autoQuality: true,
      ambientMotion: true,
    });
  });

  it('renders 5 station navigation controls, switches locale ES/EN, dark/light themes, and graphics presets', () => {
    render(<TopNavHUD />);

    expect(screen.getByRole('button', { name: /Experiencia/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Habilidades/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Proyectos/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Contacto/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Experiencia/i }));
    expect(usePortfolioStore.getState().targetSection).toBe('experiencia');
    expect(window.location.hash).toBe('#experiencia');

    // Sound, theme, language and graphics live behind the settings gear
    const settingsBtn = screen.getByRole('button', { name: /Abrir ajustes/i });
    expect(settingsBtn).toHaveAttribute('aria-expanded', 'false');
    expect(document.getElementById('hud-settings-panel')).toHaveAttribute('inert');
    fireEvent.click(settingsBtn);
    expect(settingsBtn).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById('hud-settings-panel')).not.toHaveAttribute('inert');

    fireEvent.click(screen.getByRole('button', { name: 'Rendimiento' }));
    expect(usePortfolioStore.getState().qualityPreset).toBe('performance');

    fireEvent.click(screen.getByRole('button', { name: 'Máximo' }));
    expect(usePortfolioStore.getState().qualityPreset).toBe('ultra');
    expect(screen.getByRole('button', { name: 'Máximo' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Claro' }));
    expect(usePortfolioStore.getState().theme).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');

    fireEvent.click(screen.getByRole('switch', { name: 'Movimiento ambiental' }));
    expect(usePortfolioStore.getState().ambientMotion).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
    expect(usePortfolioStore.getState().locale).toBe('en');
    expect(screen.getByRole('button', { name: /Experience/i })).toBeInTheDocument();
  });

  it('closes the settings panel on Escape and returns focus to the gear', () => {
    render(<TopNavHUD />);
    const settingsBtn = screen.getByRole('button', { name: /Abrir ajustes/i });
    fireEvent.click(settingsBtn);
    expect(settingsBtn).toHaveAttribute('aria-expanded', 'true');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(settingsBtn).toHaveAttribute('aria-expanded', 'false');
    expect(document.activeElement).toBe(settingsBtn);
  });

  it('opens mobile section drawer cleanly and closes on Escape', () => {
    render(<TopNavHUD />);

    const drawerBtn = screen.getByRole('button', { name: /Abrir navegación de secciones/i });
    expect(drawerBtn).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(drawerBtn);
    expect(drawerBtn).toHaveAttribute('aria-expanded', 'true');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(drawerBtn).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens Uplanner, GSS, Certifications, and Contact modal with LinkedIn & interactive frontend email composer', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('{"ok":true}', { status: 200, headers: { 'content-type': 'application/json' } }))
      .mockResolvedValueOnce(new Response('<html></html>', { status: 404, headers: { 'content-type': 'text/html' } }));

    render(<DetailDialog25D />);

    act(() => {
      usePortfolioStore.getState().selectNode('uplanner-rack');
    });
    expect(screen.getByText(/Practicante de Investigación y Desarrollo/i)).toBeInTheDocument();
    expect(screen.getByText(/Migración y optimización de pipelines ETL a Airflow con Polars/i)).toBeInTheDocument();

    act(() => {
      usePortfolioStore.getState().selectNode('gss-mobile');
    });
    expect(screen.getByText(/Global System Solutions/i)).toBeInTheDocument();
    expect(screen.getByText(/app móvil para gestión de pedidos/i)).toBeInTheDocument();

    expect(NODE_DETAILS['certifications-totem'].highlights.es).toHaveLength(10);
    expect(NODE_DETAILS['certifications-totem'].highlights.en).toHaveLength(10);

    // Open Contact terminal modal -> main overview should show References without Email Composer stacked beside it
    act(() => {
      usePortfolioStore.getState().selectNode('contact-terminal');
    });

    const references = screen.getByText('Referencias profesionales', { selector: 'summary' });
    expect(references.closest('details')).not.toHaveAttribute('open');
    fireEvent.click(references);
    expect(references.closest('details')).toHaveAttribute('open');
    expect(screen.getByText(/Eric Blandon/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Enviar mensaje/i })).not.toBeInTheDocument();
    // The email is a real mailto link with an explicit copy button
    expect(screen.getByRole('link', { name: /jcantor\.dev@gmail\.com/i })).toHaveAttribute(
      'href',
      'mailto:jcantor.dev@gmail.com',
    );
    expect(screen.getByRole('button', { name: /Copiar Correo/i })).toBeInTheDocument();

    const linkedinLink = screen.getByRole('link', { name: /LinkedIn/i });
    expect(linkedinLink).toHaveAttribute(
      'href',
      'https://www.linkedin.com/in/jr-cantor/',
    );

    // Click "Escribir correo" -> replaces dialog view with dedicated Email Composer + Back button
    fireEvent.click(screen.getByRole('button', { name: /Escribir correo/i }));
    const backBtn = screen.getByRole('button', { name: /Volver a canales y referencias/i });
    expect(backBtn).toBeInTheDocument();

    // Clicking Back returns to Contact overview + References
    fireEvent.click(backBtn);
    expect(screen.getByText('Referencias profesionales', { selector: 'summary' })).toBeInTheDocument();

    // Re-open Composer, validate empty submit, fill fields, and send via serverless endpoint
    fireEvent.click(screen.getByRole('button', { name: /Escribir correo/i }));

    const submitBtn = screen.getByRole('button', { name: /Enviar mensaje/i });
    fireEvent.click(submitBtn);

    // Validation errors should appear for empty fields
    expect(screen.getAllByRole('alert').length).toBeGreaterThanOrEqual(4);

    fireEvent.change(screen.getByLabelText(/Nombre o entidad/i), {
      target: { value: 'Elena Vargas' },
    });
    fireEvent.change(screen.getByLabelText(/Correo de respuesta/i), {
      target: { value: 'elena@techcorp.co' },
    });
    fireEvent.change(screen.getByLabelText(/Asunto/i), {
      target: { value: 'Oportunidad Full-Stack / Backend' },
    });
    fireEvent.change(screen.getByLabelText(/^Mensaje$/i), {
      target: {
        value: 'Hola Junior, nos interesa conversar sobre una vacante de ingeniería de software.',
      },
    });

    const authorization = screen.getByRole('checkbox', { name: /Autorizo a Junior Cantor/ });
    fireEvent.click(submitBtn);
    expect(authorization).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.click(authorization);
    fireEvent.click(submitBtn);
    expect(await screen.findByText(/¡Mensaje enviado!/i)).toBeInTheDocument();
    expect(document.querySelector('.mail-dispatch')).not.toBeNull();

    // Static host fallback (404) prepares local mailto draft
    fireEvent.click(screen.getByRole('button', { name: /Escribir otro mensaje/i }));
    fireEvent.change(screen.getByLabelText(/Nombre o entidad/i), { target: { value: 'Elena Vargas' } });
    fireEvent.change(screen.getByLabelText(/Correo de respuesta/i), { target: { value: 'elena@techcorp.co' } });
    fireEvent.change(screen.getByLabelText(/Asunto/i), { target: { value: 'Consulta' } });
    fireEvent.change(screen.getByLabelText(/^Mensaje$/i), {
      target: { value: 'Hola Junior, conversemos sobre el proyecto 3D.' },
    });
    const newAuthorization = screen.getByRole('checkbox', { name: /Autorizo a Junior Cantor/ });
    expect(newAuthorization).not.toBeChecked();
    fireEvent.click(newAuthorization);
    fireEvent.click(screen.getByRole('button', { name: /Enviar mensaje/i }));

    expect(await screen.findByRole('heading', { name: 'Borrador de correo' })).toBeInTheDocument();
    const mailtoLink = screen.getByRole('link', { name: 'Abrir app de correo' });
    expect(mailtoLink.getAttribute('href')).toContain('mailto:jcantor.dev@gmail.com');
    fetchMock.mockRestore();
  });

  it('transitions ReactiveCursor between default, hover, and active states (SUB-11)', () => {
    render(
      <>
        <ReactiveCursor />
        <BottomTelemetryHUD />
      </>,
    );

    const cursor = screen.getByTestId('reactive-cursor');
    expect(cursor).toHaveAttribute('data-cursor-state', 'default');

    act(() => {
      usePortfolioStore.getState().setHoveredNode('uplanner-rack');
    });
    expect(cursor).toHaveAttribute('data-cursor-state', 'hover');

    act(() => {
      fireEvent.pointerDown(window);
    });
    expect(cursor).toHaveAttribute('data-cursor-state', 'active');

    act(() => {
      fireEvent.pointerUp(window);
    });
    expect(cursor).toHaveAttribute('data-cursor-state', 'hover');
  });
});
