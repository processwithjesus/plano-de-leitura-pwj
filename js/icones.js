const svg = (p, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${p}</svg>`;
export const ic = {
  check: svg('<path pathLength="1" d="M5.5 12.5l4.2 4.2 8.8-9.4"/>', 'class="visto"'),
  seta: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  volta: svg('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
  antes: svg('<path d="M14.5 6l-6 6 6 6"/>'),
  depois: svg('<path d="M9.5 6l6 6-6 6"/>'),
  fechar: svg('<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>'),
  lapis: svg('<path d="M4 20l1-4.500L15.800 4.700a2.100 2.100 0 0 1 3 0l.5.5a2.100 2.100 0 0 1 0 3L8.500 19 4 20zM13.500 7l3.500 3.500"/>'),
  hoje: svg('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><path d="M8 12.3l2.7 2.7L16 9.3"/>'),
  plano: svg('<rect x="3.5" y="5" width="17" height="15.5" rx="4.5"/><path d="M8 3v4M16 3v4M3.5 10.5h17"/>'),
  biblia: svg('<path d="M12 6.8C10 5.2 7 4.6 3.5 4.8v13.6c3.5-.2 6.500.4 8.500 2 2-1.600 5-2.200 8.500-2V4.800C17 4.600 14 5.200 12 6.800zM12 6.800v13.600"/>'),
  coracao: svg('<path d="M12 20.300C6.500 16.300 3 13 3 9a4.700 4.700 0 0 1 9-2 4.700 4.700 0 0 1 9 2c0 4-3.500 7.300-9 11.300z"/>'),
  imagem: svg('<rect x="3.5" y="4" width="17" height="16" rx="4.5"/><circle cx="9" cy="9.500" r="1.500"/><path d="M4.500 17.500l5-4.500 3 2.500 3-3 5 4.500"/>'),
  feed: svg('<path d="M7.500 4h9A4.500 4.500 0 0 1 21 8.500v4a4.500 4.500 0 0 1-4.500 4.500H12l-5 3.500V17A4.500 4.500 0 0 1 3 12.500v-4A4.500 4.500 0 0 1 7.500 4zM8 9h8M8 12.500h5"/>'),
  progresso: svg('<path d="M5 20v-6M12 20V4M19 20v-9"/>'),
};
