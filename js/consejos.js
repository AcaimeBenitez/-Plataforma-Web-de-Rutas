// Lista "Antes de salir". Es un componente de React escrito sin JSX,
// así no hace falta compilar nada: el navegador ejecuta este archivo tal cual.
// React (js/vendor/react.js) se carga solo en esta página.

const COMPROBACIONES = [
  { id: 'agua', texto: 'Llevo agua suficiente' },
  { id: 'sol', texto: 'Llevo protección solar y gorra' },
  { id: 'calzado', texto: 'Llevo calzado cerrado y cómodo' },
  { id: 'bateria', texto: 'Tengo el móvil con la batería cargada' },
  { id: 'aviso', texto: 'He avisado a alguien de mi ruta y de cuándo volveré' },
  { id: 'tiempo', texto: 'He mirado el tiempo y el viento' },
  { id: 'luz', texto: 'Tengo previsto volver con luz de día' },
  { id: 'trazado', texto: 'Sé que los trazados de esta web son orientativos' },
];

const raiz = document.getElementById('consejos-raiz');

import('./vendor/react.js')
  .then(({ createElement: h, useState, createRoot }) => {
    function ListaAntesDeSalir() {
      // Las marcas solo viven en esta página: no se guardan ni se envían
      const [marcadas, setMarcadas] = useState([]);
      const total = COMPROBACIONES.length;
      const hechas = marcadas.length;
      const porcentaje = Math.round((hechas / total) * 100);

      const alternar = (id) => setMarcadas((actuales) => (
        actuales.includes(id) ? actuales.filter((x) => x !== id) : [...actuales, id]
      ));

      return h('div', null,
        h('div', { className: 'd-flex flex-wrap align-items-center justify-content-between gap-2 mb-2' },
          // role="status": el lector de pantalla anuncia el avance
          h('p', { className: 'mb-0 fw-semibold', role: 'status' }, `${hechas} de ${total} comprobaciones hechas`),
          h('button', {
            type: 'button',
            className: 'btn btn-outline-dark btn-sm',
            disabled: hechas === 0,
            onClick: () => setMarcadas([]),
          }, 'Reiniciar lista'),
        ),
        h('div', {
          className: 'progress mb-3',
          role: 'progressbar',
          'aria-label': 'Progreso de la lista',
          'aria-valuenow': porcentaje,
          'aria-valuemin': 0,
          'aria-valuemax': 100,
        }, h('div', { className: 'progress-bar', style: { width: `${porcentaje}%` } })),
        h('fieldset', null,
          h('legend', { className: 'oculto' }, 'Comprobaciones antes de salir'),
          h('ul', { className: 'list-group' },
            COMPROBACIONES.map((c) => h('li', { key: c.id, className: 'list-group-item' },
              h('div', { className: 'form-check' },
                h('input', {
                  className: 'form-check-input',
                  type: 'checkbox',
                  id: `c-${c.id}`,
                  checked: marcadas.includes(c.id),
                  onChange: () => alternar(c.id),
                }),
                h('label', { className: 'form-check-label stretched-link', htmlFor: `c-${c.id}` }, c.texto),
              ),
            )),
          ),
        ),
        // La región existe siempre, para que el aviso final se anuncie al aparecer
        h('div', { role: 'status' },
          hechas === total
            ? h('div', { className: 'alert alert-success mt-3 mb-0' }, 'Todo listo. Disfruta de la ruta con prudencia.')
            : null,
        ),
      );
    }

    createRoot(raiz).render(h(ListaAntesDeSalir));
  })
  .catch((error) => {
    console.warn('No se pudo cargar la lista:', error);
    raiz.textContent = 'No se ha podido cargar la lista. Recarga la página.';
  });
