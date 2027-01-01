# Tarea 7: diseño visual

Objetivo: que la aplicación sea cómoda de usar en un teléfono y clara en un escritorio.

## Decisiones

- **Primero lo que se consulta.** El panel y las listas quedan a la vista. Los
  formularios se abren con "Nueva cotización" y "Nuevo cliente".
- **El color acompaña, no reemplaza.** Cada estado tiene un color, pero siempre se lee
  también su nombre.
- **CSS propio, sin biblioteca de componentes.** Son pocas pantallas, y así se usan los
  controles del navegador, que ya funcionan bien con teclado y lectores de pantalla.

## Criterios de aceptación

1. De 320 píxeles de ancho en adelante no hay que desplazarse hacia los lados.
2. En el teléfono, botones y campos miden al menos 44 píxeles de alto.
3. En pantallas anchas, clientes se muestra al lado de cotizaciones.
4. axe no encuentra problemas de accesibilidad WCAG 2.2 A y AA en el ingreso ni en la
   página de trabajo.
5. Lo que ya funcionaba sigue funcionando.

## Casos límite

| Caso | Resultado esperado | Prueba |
| --- | --- | --- |
| Nombres y detalles del largo máximo, sin espacios | Se cortan en varias líneas y no rompen la página | E2E |
| Monto máximo | Se lee completo | E2E |
| Mensajes de error visibles | Mantienen contraste y tamaño | E2E |
| Uso con teclado | El foco siempre se ve | revisión manual |
| Preferencia de reducir movimiento | No hay animaciones | no aplica: no se usan |

axe detecta solo una parte de los problemas de accesibilidad. No reemplaza una prueba
con lector de pantalla ni con personas.

## Fuera de esta tarea

Modo oscuro, logotipo, gráficos, búsqueda y paginación de las listas.
